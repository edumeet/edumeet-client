import type WebTorrent from 'webtorrent';
import type FSAChunkStore from 'fsa-chunk-store';
import { Logger } from '../utils/Logger';
import { folderChunkStore, openTabFolder } from './fileStorage';

const logger = new Logger('FileService');

export type LocalTorrentFile = WebTorrent.TorrentFile & {
	blob: () => Promise<Blob>;
};

export type LocalWebTorrent = WebTorrent.Torrent & {
	files?: LocalTorrentFile[];
};

type WebTorrentConstructor = typeof WebTorrent;

type StoreOptions = Pick<WebTorrent.TorrentOptions, 'store' | 'destroyStoreOnDestroy'>;

export class FileService {
	private activeClient?: WebTorrent.Instance;
	private legacyClients: WebTorrent.Instance[] = [];
	private TorrentCtor?: WebTorrentConstructor;
	private StoreCtor?: typeof FSAChunkStore;
	private watchedLegacyClients = new WeakSet<WebTorrent.Instance>();
	private legacyCleanupTimer?: number;
	private tabFolder?: Promise<FileSystemDirectoryHandle | undefined>;
	private storeOptions?: StoreOptions;

	public tracker?: string;
	public maxFileSize: number = 100_000_000;
	public iceServers: RTCIceServer[] = [];

	private async getCtor(): Promise<WebTorrentConstructor> {
		if (this.TorrentCtor) return this.TorrentCtor;

		const [ mod, store ] = await Promise.all([
			import('webtorrent'),
			import('fsa-chunk-store').catch((error) => {
				logger.warn('getCtor() WebTorrent keeps its default store [error:%o]', error);

				return undefined;
			}),
		]);

		const Ctor =
			(mod as unknown as { default?: WebTorrentConstructor }).default
			|| (mod as unknown as WebTorrentConstructor);

		this.StoreCtor = store?.default;
		this.TorrentCtor = Ctor;

		return Ctor;
	}

	private async createClient(iceServers: RTCIceServer[]): Promise<WebTorrent.Instance> {
		const Ctor = await this.getCtor();

		logger.debug('createClient() iceServers used=%o', iceServers);

		return new Ctor({
			tracker: {
				rtcConfig: {
					iceServers,
				},
			},
		});
	}

	private async init(): Promise<void> {
		if (this.activeClient) return;

		logger.debug('init()');

		this.activeClient = await this.createClient(this.iceServers);
	}

	public prepareStorage(): Promise<FileSystemDirectoryHandle | undefined> {
		this.tabFolder ??= openTabFolder().then(({ folder }) => folder, (error) => {
			logger.warn('prepareStorage() WebTorrent keeps its default store [error:%o]', error);

			return undefined;
		});

		return this.tabFolder;
	}

	private async getStoreOptions(): Promise<StoreOptions> {
		if (!this.storeOptions) {
			await this.getCtor();
			const folder = await this.prepareStorage();

			this.storeOptions = folder && this.StoreCtor ? {
				store: folderChunkStore(this.StoreCtor, folder) as unknown as StoreOptions['store'],
				destroyStoreOnDestroy: true,
			} : { destroyStoreOnDestroy: true };
		}

		return this.storeOptions;
	}

	private getAllClients(): WebTorrent.Instance[] {
		const clients: WebTorrent.Instance[] = [];

		if (this.activeClient) clients.push(this.activeClient);
		if (this.legacyClients.length) clients.push(...this.legacyClients);

		return clients;
	}

	private scheduleLegacyCleanup(): void {
		if (this.legacyCleanupTimer) return;

		this.legacyCleanupTimer = window.setTimeout(() => {
			this.legacyCleanupTimer = undefined;
			this.gcLegacyClients();
		}, 0);
	}

	private trackLegacyClient(client: WebTorrent.Instance): void {
		if (this.watchedLegacyClients.has(client)) return;

		this.watchedLegacyClients.add(client);

		const attachTorrentListeners = (torrent: WebTorrent.Torrent) => {
			torrent.on('done', () => this.scheduleLegacyCleanup());
			torrent.on('error', () => this.scheduleLegacyCleanup());
		};

		for (const torrent of client.torrents || []) {
			attachTorrentListeners(torrent);
		}

		client.on('torrent', (torrent: WebTorrent.Torrent) => {
			attachTorrentListeners(torrent);
		});

		this.scheduleLegacyCleanup();
	}

	private gcLegacyClients(): void {
		const stillNeeded: WebTorrent.Instance[] = [];

		for (const client of this.legacyClients) {
			if (client.torrents?.length) {
				stillNeeded.push(client);
				continue;
			}

			client.destroy?.();
		}

		this.legacyClients = stillNeeded;
	}

	public async getTorrent(magnetURI: string) {
		for (const client of this.getAllClients()) {
			// get() resolves a Promise; without the await the lookup sees an
			// always-truthy Promise and stops at the first client.
			const torrent = await client.get(magnetURI);

			if (torrent) return torrent as LocalWebTorrent;
		}

		return undefined;
	}

	public async reinitWithIceServers(iceServers: RTCIceServer[]) {
		this.iceServers = iceServers;

		if (this.activeClient) {
			this.trackLegacyClient(this.activeClient);
			this.legacyClients.push(this.activeClient);
			this.activeClient = undefined;
		}

		this.activeClient = await this.createClient(this.iceServers);

		this.scheduleLegacyCleanup();
	}

	public async sendFiles(files: FileList): Promise<string> {
		await this.init();

		const storeOptions = await this.getStoreOptions();

		return new Promise((resolve) => {
			this.activeClient?.seed(
				files,
				{ ...storeOptions, ...(this.tracker ? { announceList: [ [ this.tracker ] ], private: true } : {}) },
				(newTorrent) => resolve(newTorrent.magnetURI)
			);
		});
	}

	public async downloadFile(magnetURI: string): Promise<LocalWebTorrent | undefined> {
		await this.init();

		const existingTorrent = await this.getTorrent(magnetURI);

		if (existingTorrent)
			return existingTorrent as LocalWebTorrent;

		const storeOptions = await this.getStoreOptions();

		return new Promise((resolve) => {
			this.activeClient?.add(magnetURI, storeOptions, (torrent) => {
				resolve(torrent as LocalWebTorrent);
			});
		});
	}

	public async removeFile(magnetURI: string): Promise<void> {
		const removals: Promise<void>[] = [];

		for (const client of this.getAllClients()) {
			const torrent = await client.get(magnetURI);

			if (!torrent) continue;

			removals.push(new Promise((resolve) => {
				// remove() rejects if the torrent went away between the lookup and here;
				// without the catch this promise would stay pending forever.
				client.remove(magnetURI, { destroyStore: true }, () => resolve())
					.catch(() => resolve());
			}));
		}

		await Promise.all(removals);

		this.scheduleLegacyCleanup();
	}

	public async removeFiles(): Promise<void> {
		for (const client of this.getAllClients()) {
			const torrents = client.torrents ? [ ...client.torrents ] : [];

			for (const torrent of torrents) {
				client.remove(torrent, { destroyStore: true }).catch(() => {});
			}
		}

		this.scheduleLegacyCleanup();
	}
}
