import type FSAChunkStore from 'fsa-chunk-store';
import { Logger } from '../utils/Logger';

const logger = new Logger('FileStorage');

// OPFS is shared by all tabs of a browser profile and WebTorrent names a torrent's folder after
// the torrent only, so every tab keeps its pieces in a folder of its own, held by a Web Lock.
const FOLDER_PREFIX = 'filesharing-';
const LOCK_PREFIX = 'edumeet-filesharing-';
// Earlier clients kept "<torrent name> - <first 8 hex of the infohash>" folders in the OPFS root.
const OLD_FOLDER = / - [0-9a-f]{8}$/;
const PIECE_FILE = /^\d+$/;

type Folder = FileSystemDirectoryHandle & {
	entries(): AsyncIterableIterator<[ string, FileSystemHandle ]>;
};

export type StorageAccess = Pick<StorageManager, 'getDirectory'>;
export type LockAccess = Pick<LockManager, 'request'>;

const holdLock = (locks: LockAccess, name: string): Promise<void> =>
	new Promise((acquired, failed) => {
		locks.request(name, () => {
			acquired();

			return new Promise<void>(() => {});
		}).catch(failed);
	});

const isOldTorrentFolder = async (name: string, folder: Folder): Promise<boolean> => {
	if (!OLD_FOLDER.test(name)) return false;

	for await (const [ entryName, entry ] of folder.entries())
		if (entry.kind !== 'file' || !PIECE_FILE.test(entryName)) return false;

	return true;
};

const removeLeftovers = async (root: Folder, locks: LockAccess): Promise<void> => {
	const folders: [ string, Folder ][] = [];

	for await (const [ name, entry ] of root.entries())
		if (entry.kind === 'directory') folders.push([ name, entry as Folder ]);

	for (const [ name, folder ] of folders) {
		try {
			if (name.startsWith(FOLDER_PREFIX)) {
				// The lock is free only when the tab that made the folder is gone.
				await locks.request(`${LOCK_PREFIX}${name.slice(FOLDER_PREFIX.length)}`, { ifAvailable: true }, async (lock) => {
					if (lock) await root.removeEntry(name, { recursive: true });
				});
			} else if (await isOldTorrentFolder(name, folder)) {
				await root.removeEntry(name, { recursive: true });
			}
		} catch (error) {
			logger.debug('removeLeftovers() not removed [name:%s, error:%o]', name, error);
		}
	}
};

export interface TabFolder {
	folder: FileSystemDirectoryHandle;
	// Removing many old pieces takes seconds, so sharing and downloading do not wait for it.
	leftoversRemoved: Promise<void>;
}

export const openTabFolder = async (
	storage: StorageAccess = navigator.storage,
	locks: LockAccess | undefined = navigator.locks,
	id: string = crypto.randomUUID()
): Promise<TabFolder> => {
	const root = await storage.getDirectory() as Folder;
	let leftoversRemoved = Promise.resolve();

	if (locks) {
		await holdLock(locks, `${LOCK_PREFIX}${id}`);
		leftoversRemoved = removeLeftovers(root, locks)
			.catch((error) => logger.debug('openTabFolder() leftovers not removed [error:%o]', error));
	}

	return { folder: await root.getDirectoryHandle(`${FOLDER_PREFIX}${id}`, { create: true }), leftoversRemoved };
};

// Without `files` the store keeps a torrent in <folder>/<torrent name> - <8 hex>/<piece index>, as
// WebTorrent's default store does in the OPFS root. The store module is passed in: it changes
// globals when it loads, so it loads with WebTorrent, not with the app.
export const folderChunkStore = (Store: typeof FSAChunkStore, folder: FileSystemDirectoryHandle) =>
	class FolderChunkStore extends Store {
		constructor(chunkLength: number, opts: { name?: string, length?: number } = {}) {
			super(chunkLength, { name: opts.name, length: opts.length, rootDir: Promise.resolve(folder) });
		}
	};
