import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import FSAChunkStore from 'fsa-chunk-store';
import { folderChunkStore, openTabFolder, type LockAccess, type StorageAccess } from './fileStorage';

// A browser profile: one OPFS for all its tabs, where a handle to a removed entry stops working,
// and Web Locks that a tab holds until it closes.
class FakeFile {
	removed = false;
	data = new Uint8Array(0);
	name: string;

	constructor(name: string) {
		this.name = name;
	}
}

class FakeDir {
	removed = false;
	children = new Map<string, FakeFile | FakeDir>();
	name: string;

	constructor(name: string) {
		this.name = name;
	}
}

const notFound = () => new DOMException('A requested file or directory could not be found', 'NotFoundError');

const markRemoved = (entry: FakeFile | FakeDir): void => {
	entry.removed = true;
	if (entry instanceof FakeDir) entry.children.forEach(markRemoved);
};

const childOf = (dir: FakeDir, name: string, create: boolean, kind: 'file' | 'directory'): FakeFile | FakeDir => {
	if (dir.removed) throw notFound();
	let entry = dir.children.get(name);

	if (entry && (entry instanceof FakeDir) !== (kind === 'directory')) throw new DOMException('type mismatch', 'TypeMismatchError');
	if (!entry) {
		if (!create) throw notFound();
		entry = kind === 'directory' ? new FakeDir(name) : new FakeFile(name);
		dir.children.set(name, entry);
	}

	return entry;
};

const fileHandle = (file: FakeFile) => ({
	kind: 'file',
	name: file.name,
	getFile: async () => {
		if (file.removed) throw notFound();

		return new File([ file.data ], file.name);
	},
	createWritable: async ({ keepExistingData = false } = {}) => {
		if (file.removed) throw notFound();
		let data = keepExistingData ? file.data.slice() : new Uint8Array(0);

		return {
			write: async (chunk: Uint8Array) => {
				const next = new Uint8Array(data.length + chunk.length);

				next.set(data);
				next.set(chunk, data.length);
				data = next;
			},
			close: async () => {
				if (file.removed) throw notFound();
				file.data = data;
			},
		};
	},
});

const dirHandle = (dir: FakeDir): FileSystemDirectoryHandle => ({
	kind: 'directory',
	name: dir.name,
	getDirectoryHandle: async (name: string, { create = false } = {}) => dirHandle(childOf(dir, String(name), create, 'directory') as FakeDir),
	getFileHandle: async (name: string, { create = false } = {}) => fileHandle(childOf(dir, String(name), create, 'file') as FakeFile),
	removeEntry: async (name: string, { recursive = false } = {}) => {
		if (dir.removed) throw notFound();
		const entry = dir.children.get(name);

		if (!entry) throw notFound();
		if (entry instanceof FakeDir && entry.children.size && !recursive) throw new DOMException('not empty', 'InvalidModificationError');
		markRemoved(entry);
		dir.children.delete(name);
	},
	entries: async function *() {
		if (dir.removed) throw notFound();
		for (const [ name, entry ] of [ ...dir.children ])
			yield [ name, entry instanceof FakeDir ? dirHandle(entry) : fileHandle(entry) ];
	},
}) as unknown as FileSystemDirectoryHandle;

const browserProfile = () => {
	const root = new FakeDir('');
	const held = new Set<string>();
	const storage: StorageAccess = { getDirectory: async () => dirHandle(root) };

	const tab = () => {
		const mine = new Set<string>();
		const locks = {
			request: async (name: string, ...args: unknown[]) => {
				// eslint-disable-next-line no-unused-vars
				const callback = args.pop() as (lock: Lock | null) => Promise<unknown>;
				const options = (args[0] ?? {}) as LockOptions;

				if (held.has(name)) {
					if (options.ifAvailable) return callback(null);
					throw new Error('waiting for a held lock is not modelled');
				}
				held.add(name);
				mine.add(name);
				try {
					return await callback({ name, mode: 'exclusive' });
				} finally {
					held.delete(name);
					mine.delete(name);
				}
			},
		} as unknown as LockAccess;

		return { storage, locks, close: () => mine.forEach((name) => held.delete(name)) };
	};

	const folderNames = () => [ ...root.children.keys() ].sort();

	return { root: dirHandle(root), tab, folderNames };
};

type Tab = ReturnType<ReturnType<typeof browserProfile>['tab']>;

const TORRENT = 'F1.bin - 1a2b3c4d';
const PIECES = [ Uint8Array.of(1, 2, 3, 4), Uint8Array.of(5, 6, 7, 8) ];

const openStore = (folder: FileSystemDirectoryHandle) => new (folderChunkStore(FSAChunkStore, folder))(4, { name: TORRENT, length: 8 });

const openFolder = async (tab: Tab, id: string) => {
	const { folder, leftoversRemoved } = await openTabFolder(tab.storage, tab.locks, id);

	await leftoversRemoved;

	return folder;
};

const joinWithFile = async (tab: Tab, id: string) => {
	const folder = await openFolder(tab, id);
	const store = openStore(folder);

	await Promise.all(PIECES.map((piece, index) => store.put(index, piece)));

	return { folder, store };
};

const readAll = (store: ReturnType<typeof openStore>) => Promise.all(PIECES.map((_, index) => store.get(index)));

const addFolder = async (parent: FileSystemDirectoryHandle, name: string, files: string[] = [], folders: string[] = []) => {
	const folder = await parent.getDirectoryHandle(name, { create: true });

	for (const file of files) await folder.getFileHandle(file, { create: true });
	for (const sub of folders) await folder.getDirectoryHandle(sub, { create: true });
};

describe('file sharing storage of a tab', () => {
	// The store checks that OPFS exists, but must keep to the folder it is given.
	beforeAll(() => vi.stubGlobal('navigator', {
		storage: { getDirectory: () => Promise.reject(new Error('the OPFS root was used')) },
	}));
	afterAll(() => vi.unstubAllGlobals());

	it('keeps a file of two tabs of one browser apart: when one tab removes it, the other still has all pieces', async () => {
		const profile = browserProfile();
		const laptopTab1 = await joinWithFile(profile.tab(), 'tab1');
		const laptopTab2 = profile.tab();
		const tab2Store = openStore(await openFolder(laptopTab2, 'tab2'));

		expect(await tab2Store.get(0)).toBeInstanceOf(Error);

		await Promise.all(PIECES.map((piece, index) => tab2Store.put(index, piece)));
		await tab2Store.destroy();

		expect(await readAll(laptopTab1.store)).toEqual(PIECES);
		expect(profile.folderNames()).toEqual([ 'filesharing-tab1', 'filesharing-tab2' ]);
	});

	it('starts without pieces when a tab downloads a file again after removing it', async () => {
		const profile = browserProfile();
		const { folder, store } = await joinWithFile(profile.tab(), 'tab');

		await store.destroy();

		expect(await openStore(folder).get(0)).toBeInstanceOf(Error);
	});

	it('gives a reloaded tab a new folder and removes the one of the page before', async () => {
		const profile = browserProfile();
		const before = profile.tab();

		await joinWithFile(before, 'before');
		before.close();

		const after = profile.tab();
		const store = openStore(await openFolder(after, 'after'));

		expect(profile.folderNames()).toEqual([ 'filesharing-after' ]);
		expect(await store.get(0)).toBeInstanceOf(Error);
	});

	it('removes the folder of a closed or crashed tab and keeps the one of a running tab', async () => {
		const profile = browserProfile();
		const running = await joinWithFile(profile.tab(), 'running');
		const crashed = profile.tab();

		await joinWithFile(crashed, 'crashed');
		crashed.close();

		const next = profile.tab();

		await openFolder(next, 'next');

		expect(profile.folderNames()).toEqual([ 'filesharing-next', 'filesharing-running' ]);
		expect(await readAll(running.store)).toEqual(PIECES);
	});

	it('removes the piece folders of earlier clients and keeps other content', async () => {
		const profile = browserProfile();

		await addFolder(profile.root, 'F1.bin - 1a2b3c4d', [ '0', '1', '2' ]);
		await addFolder(profile.root, 'chunks only - 00ff00ff');
		await addFolder(profile.root, 'images', [ 'background.png' ]);
		await addFolder(profile.root, 'recordings', [ '0' ]);
		await addFolder(profile.root, 'Trip - 2024abcd', [ 'notes.txt' ]);
		await addFolder(profile.root, 'Photos - 1a2b3c4d', [], [ '0' ]);
		await profile.root.getFileHandle('F2.bin - 1a2b3c4d', { create: true });

		await openFolder(profile.tab(), 'tab');

		expect(profile.folderNames()).toEqual([
			'F2.bin - 1a2b3c4d', 'Photos - 1a2b3c4d', 'Trip - 2024abcd', 'filesharing-tab', 'images', 'recordings'
		]);
	});

	it('still gets a folder of its own when the leftovers cannot be listed', async () => {
		const profile = browserProfile();
		const tab = profile.tab();
		const unlistable = { ...profile.root, entries: () => { throw new DOMException('not allowed', 'SecurityError'); } };
		const storage: StorageAccess = { getDirectory: async () => unlistable as unknown as FileSystemDirectoryHandle };

		const { folder, leftoversRemoved } = await openTabFolder(storage, tab.locks, 'tab');

		await leftoversRemoved;
		expect(folder.name).toBe('filesharing-tab');
	});

	it('gives the tab its folder before the leftovers are removed', async () => {
		const profile = browserProfile();
		const tab = profile.tab();
		let removing = 0;
		const removeEntry = () => {
			removing++;

			return new Promise(() => {});
		};
		const slow = { ...profile.root, removeEntry };
		const storage: StorageAccess = { getDirectory: async () => slow as unknown as FileSystemDirectoryHandle };

		await addFolder(profile.root, 'F1.bin - 1a2b3c4d', [ '0' ]);

		const { folder } = await openTabFolder(storage, tab.locks, 'tab');

		expect(folder.name).toBe('filesharing-tab');
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(removing).toBe(1);
	});

	it('uses a folder of its own and removes nothing without Web Locks', async () => {
		const profile = browserProfile();
		const crashed = profile.tab();

		await joinWithFile(crashed, 'crashed');
		crashed.close();
		await addFolder(profile.root, 'F1.bin - 1a2b3c4d', [ '0' ]);

		const { leftoversRemoved } = await openTabFolder(profile.tab().storage, undefined, 'nolocks');

		await leftoversRemoved;

		expect(profile.folderNames()).toEqual([ 'F1.bin - 1a2b3c4d', 'filesharing-crashed', 'filesharing-nolocks' ]);
	});
});
