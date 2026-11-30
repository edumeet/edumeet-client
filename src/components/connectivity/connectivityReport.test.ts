import { describe, expect, test } from 'vitest';
import type { ClientMonitor } from '@observertc/client-monitor-js';
import { buildConnectivityReport } from './connectivityReport';

type FakeTrack = {
	direction?: 'inbound' | 'outbound';
	readyState?: MediaStreamTrack['readyState'];
	paused?: boolean;
	remoteOutboundTrackPaused?: boolean;
};

/** A connected client, with just enough of a ClientMonitor for the report to read. */
const fakeMonitor = ({ issues = [], tracks = [], receiving = 0 }: { issues?: string[]; tracks?: FakeTrack[]; receiving?: number } = {}) => ({
	getActiveIssuesByType: (type: string) => issues.filter((issue) => issue === type),
	peerConnections: [ {
		connectionState: 'connected',
		localIceCandidates: [ { candidateType: 'host' } ],
		selectedIceCandidatePairs: [ { pathKind: 'direct', currentRoundTripTime: 0.018 } ],
	} ],
	iceCandidatePairs: [ { responsesReceived: 1 } ],
	iceTransports: [ { dtlsState: 'connected' } ],
	sendingAudioBitrate: 2000,
	sendingVideoBitrate: 0,
	receivingAudioBitrate: receiving,
	receivingVideoBitrate: 0,
	tracks: tracks.map((track) => ({
		direction: track.direction ?? 'inbound',
		readyState: track.readyState ?? 'live',
		paused: track.paused ?? false,
		remoteOutboundTrackPaused: track.remoteOutboundTrackPaused ?? false,
	})),
}) as unknown as ClientMonitor;

const inbound = (monitor: ClientMonitor, expectInbound = true) => {
	const report = buildConnectivityReport(monitor, { expectInbound });

	return { culprit: report.culprit, ...report.checks.find((check) => check.id === 'inbound') };
};

describe('buildConnectivityReport, receiving media', () => {
	test('alone in the room there is nothing to verify', () => {
		expect(inbound(fakeMonitor(), false)).toMatchObject({ status: 'skipped', skipReason: 'alone', culprit: undefined });
	});

	// The other participant joined muted with the camera off. The media server
	// still sends bandwidth probes, which the library reports as a stalled demux.
	test('a muted participant is no connection problem, whatever the library raised', () => {
		const monitor = fakeMonitor({
			issues: [ 'transport-demux-stalled' ],
			tracks: [ { remoteOutboundTrackPaused: true }, { direction: 'outbound' } ],
		});

		expect(inbound(monitor)).toMatchObject({ status: 'skipped', skipReason: 'nothingSent', issues: [], culprit: undefined });
	});

	test('others in the room without any track, a locally paused or an ended track: nothing is due either', () => {
		expect(inbound(fakeMonitor({ issues: [ 'transport-demux-stalled' ] })).status).toBe('skipped');
		expect(inbound(fakeMonitor({ issues: [ 'transport-demux-stalled' ], tracks: [ { paused: true } ] })).status).toBe('skipped');
		expect(inbound(fakeMonitor({ issues: [ 'transport-demux-stalled' ], tracks: [ { readyState: 'ended' } ] })).status).toBe('skipped');
	});

	test('a stalled demux is reported while a track is due', () => {
		const monitor = fakeMonitor({ issues: [ 'transport-demux-stalled' ], tracks: [ { remoteOutboundTrackPaused: true }, {} ] });
		const check = inbound(monitor);

		expect(check.status).toBe('failed');
		expect(check.culprit).toBe('inbound');
		expect(check.issues?.map((issue) => issue.key)).toEqual([ 'transport-demux-stalled' ]);
	});

	test('a due track that has not delivered yet is pending, one that delivers is ok', () => {
		expect(inbound(fakeMonitor({ tracks: [ {} ] })).status).toBe('pending');
		expect(inbound(fakeMonitor({ tracks: [ {} ], receiving: 24000 }))).toMatchObject({ status: 'ok', detail: '24 kbps' });
	});

	test('arriving media counts even when every track claims to be paused', () => {
		expect(inbound(fakeMonitor({ tracks: [ { remoteOutboundTrackPaused: true } ], receiving: 24000 })).status).toBe('ok');
	});
});
