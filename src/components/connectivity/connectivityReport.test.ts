import { describe, expect, test } from 'vitest';
import type { ClientMonitor } from '@observertc/client-monitor-js';
import { InboundExpectation, buildConnectivityReport, inboundExpectationOf } from './connectivityReport';

/**
 * A connected client, with just enough of a ClientMonitor for the report to read.
 * It has no tracks: that is what the library knows before the first packet.
 */
const fakeMonitor = ({ issues = [], receiving = 0 }: { issues?: string[]; receiving?: number } = {}) => ({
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
	tracks: [],
}) as unknown as ClientMonitor;

const inboundCheck = (monitor: ClientMonitor, inbound: InboundExpectation) => {
	const report = buildConnectivityReport(monitor, { inbound });

	return { culprit: report.culprit, ...report.checks.find((check) => check.id === 'inbound') };
};

const due = { localPaused: false, remotePaused: false };
const muted = { localPaused: false, remotePaused: true };
const pausedHere = { localPaused: true, remotePaused: false };

describe('inboundExpectationOf', () => {
	test('alone in the room nothing is expected, whatever is left of the consumers', () => {
		expect(inboundExpectationOf(0, [])).toBe('alone');
		expect(inboundExpectationOf(0, [ due ])).toBe('alone');
	});

	test('nothing is sent while there is no consumer, or every one is paused on either side', () => {
		expect(inboundExpectationOf(1, [])).toBe('nothingSent');
		expect(inboundExpectationOf(1, [ muted ])).toBe('nothingSent');
		expect(inboundExpectationOf(1, [ pausedHere ])).toBe('nothingSent');
		expect(inboundExpectationOf(2, [ muted, pausedHere, { localPaused: true, remotePaused: true } ])).toBe('nothingSent');
	});

	test('one consumer that is paused on neither side is enough', () => {
		expect(inboundExpectationOf(2, [ muted, pausedHere, due ])).toBe('due');
	});
});

describe('buildConnectivityReport, receiving media', () => {
	test('alone in the room there is nothing to verify', () => {
		expect(inboundCheck(fakeMonitor(), 'alone')).toMatchObject({ status: 'skipped', skipReason: 'alone', culprit: undefined });
	});

	// The other participant joined muted with the camera off. The media server
	// still sends bandwidth probes, which the library reports as a stalled demux.
	test('a muted participant is no connection problem, whatever the library raised', () => {
		expect(inboundCheck(fakeMonitor({ issues: [ 'transport-demux-stalled' ] }), 'nothingSent'))
			.toMatchObject({ status: 'skipped', skipReason: 'nothingSent', issues: [], culprit: undefined });
	});

	test('media that is due and has not delivered a packet yet is pending, not skipped', () => {
		const check = inboundCheck(fakeMonitor(), 'due');

		expect(check.status).toBe('pending');
		expect(check.skipReason).toBeUndefined();
	});

	test('a stalled demux is reported while media is due', () => {
		const check = inboundCheck(fakeMonitor({ issues: [ 'transport-demux-stalled' ] }), 'due');

		expect(check.status).toBe('failed');
		expect(check.culprit).toBe('inbound');
		expect(check.issues?.map((issue) => issue.key)).toEqual([ 'transport-demux-stalled' ]);
	});

	test('due media that arrives is ok', () => {
		expect(inboundCheck(fakeMonitor({ receiving: 24000 }), 'due')).toMatchObject({ status: 'ok', detail: '24 kbps' });
	});

	test('arriving media counts even when every consumer claims to be paused', () => {
		expect(inboundCheck(fakeMonitor({ receiving: 24000 }), 'nothingSent').status).toBe('ok');
	});
});

describe('icePath check', () => {
	const icePath = (issue: string, inbound: InboundExpectation, receiving = 0) =>
		buildConnectivityReport(fakeMonitor({ issues: [ issue ], receiving }), { inbound });

	test.each<InboundExpectation>([ 'alone', 'nothingSent' ])('a silent connection is no problem while nothing is due (%s)', (inbound) => {
		const report = icePath('ice-transport-stalled', inbound);

		expect(report.culprit).toBeUndefined();
		expect(report.checks.find((check) => check.id === 'icePath')).toMatchObject({ status: 'ok', issues: [] });
	});

	test('a silent connection is reported while media is due', () => {
		expect(icePath('ice-transport-stalled', 'due').culprit).toBe('icePath');
	});

	test.each([ 'ice-disconnected', 'ice-connection-failed' ])('%s is reported also alone in the room', (issue) => {
		expect(icePath(issue, 'alone').culprit).toBe('icePath');
	});
});
