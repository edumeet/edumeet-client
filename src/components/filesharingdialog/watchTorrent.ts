import type WebTorrent from 'webtorrent';

export type WatchedTorrent = Pick<WebTorrent.Torrent, 'done' | 'progress' | 'on' | 'removeListener'>;

export interface TorrentState {
	done: boolean;
	progress: number;
}

// eslint-disable-next-line no-unused-vars
type OnChange = (state: TorrentState) => void;

// A torrent can be done before the list watches it: when it was in this tab already, or when the
// pieces were verified at once, its 'done' event has gone by.
export const watchTorrent = (torrent: WatchedTorrent, onChange: OnChange): () => void => {
	const update = () => onChange({ done: torrent.done, progress: torrent.progress || 0 });

	torrent.on('download', update);
	torrent.on('done', update);
	update();

	return () => {
		torrent.removeListener('download', update);
		torrent.removeListener('done', update);
	};
};
