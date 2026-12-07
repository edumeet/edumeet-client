import { EventEmitter } from 'events';
import { describe, expect, it, vi } from 'vitest';
import { watchTorrent, type WatchedTorrent } from './watchTorrent';

const torrent = (done: boolean, progress: number) => Object.assign(new EventEmitter(), { done, progress });
const watched = (state: ReturnType<typeof torrent>) => state as unknown as WatchedTorrent;

describe('the state of a file in the file list', () => {
	it('is done at once for a torrent that was complete before the list watched it', () => {
		const onChange = vi.fn();

		watchTorrent(watched(torrent(true, 1)), onChange);

		expect(onChange).toHaveBeenLastCalledWith({ done: true, progress: 1 });
	});

	it('follows the progress of a download and is done with the done event', () => {
		const downloading = torrent(false, 0);
		const onChange = vi.fn();

		watchTorrent(watched(downloading), onChange);
		expect(onChange).toHaveBeenLastCalledWith({ done: false, progress: 0 });

		downloading.progress = 0.5;
		downloading.emit('download');
		expect(onChange).toHaveBeenLastCalledWith({ done: false, progress: 0.5 });

		Object.assign(downloading, { progress: 1, done: true });
		downloading.emit('done');
		expect(onChange).toHaveBeenLastCalledWith({ done: true, progress: 1 });
	});

	it('stops when the list no longer shows the file and leaves other listeners alone', () => {
		const downloading = torrent(false, 0);
		const onChange = vi.fn();
		const other = vi.fn();

		downloading.on('done', other);
		const stop = watchTorrent(watched(downloading), onChange);

		stop();
		onChange.mockClear();
		downloading.emit('download');
		downloading.emit('done');

		expect(onChange).not.toHaveBeenCalled();
		expect(other).toHaveBeenCalledTimes(1);
	});
});
