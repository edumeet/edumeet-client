import type { Meeting } from './types';

export type MeetingTokenRejection = 'required' | 'invalid' | 'early' | 'over';

const REJECTIONS: MeetingTokenRejection[] = [ 'required', 'invalid', 'early', 'over' ];

// The meeting a refused token belongs to, for early and over: the token is right, the time is not.
export interface MeetingTokenWindow {
	startsAt?: number;
	endsAt?: number;
}

export interface StoredMeetingTokenRejection extends MeetingTokenWindow {
	reason: MeetingTokenRejection;
	meetingToken?: string;
}

export const isMeetingClosed = (reason?: MeetingTokenRejection): boolean => reason === 'early' || reason === 'over';

const finite = (value: unknown): number | undefined => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);

export const meetingTokenWindow = (raw?: { startsAt?: unknown, endsAt?: unknown }): MeetingTokenWindow => ({
	startsAt: finite(raw?.startsAt),
	endsAt: finite(raw?.endsAt)
});

export const MEETING_TOKEN_REJECTION_KEY = 'edumeet.meetingTokenRejection';

export const normalizeMeetingToken = (raw: string | null | undefined): string | undefined => {
	if (typeof raw !== 'string') return undefined;

	const token = raw.trim().toUpperCase();

	return token.length > 0 ? token : undefined;
};

export const meetingTokenFromUrl = (href: string): string | undefined =>
	normalizeMeetingToken(new URL(href).searchParams.get('meetingToken'));

const withMeetingToken = (path: string, meetingToken?: string): string =>
	(meetingToken ? `${path}?meetingToken=${encodeURIComponent(meetingToken)}` : path);

// Room names are not restricted. Encoded, a name stays one path segment: `/other.example`
// would otherwise make the address `//other.example`, which the browser opens as another
// site, and a link with a space stops at the space in mail clients and calendars.
export const roomPath = (roomName: string, meetingToken?: string): string =>
	withMeetingToken(`/${encodeURIComponent(roomName)}`, meetingToken);

// Meetings-only rooms need the token; the rest of the address (display name and the like) stays out.
// The path is the page's own, which the browser keeps encoded.
export const inviteUrl = (href: string, meetingToken?: string): string => {
	const { origin, pathname } = new URL(href);

	return `${origin}${withMeetingToken(pathname, meetingToken)}`;
};

export const meetingJoinPath = (meeting: Meeting): string =>
	roomPath(meeting.room?.name ?? '', meeting.room?.meetingsOnly ? meeting.meetingToken : undefined);

export const storeMeetingTokenRejection = (rejection: StoredMeetingTokenRejection): void => {
	try {
		sessionStorage.setItem(MEETING_TOKEN_REJECTION_KEY, JSON.stringify(rejection));
	} catch {
		// sessionStorage may be unavailable (private mode); the dialog then simply opens without the field
	}
};

export const takeMeetingTokenRejection = (): StoredMeetingTokenRejection | undefined => {
	try {
		const raw = sessionStorage.getItem(MEETING_TOKEN_REJECTION_KEY);

		if (!raw) return undefined;
		sessionStorage.removeItem(MEETING_TOKEN_REJECTION_KEY);

		const parsed = JSON.parse(raw) as Partial<StoredMeetingTokenRejection>;

		if (!parsed.reason || !REJECTIONS.includes(parsed.reason)) return undefined;

		return { reason: parsed.reason, meetingToken: normalizeMeetingToken(parsed.meetingToken), ...meetingTokenWindow(parsed) };
	} catch {
		return undefined;
	}
};
