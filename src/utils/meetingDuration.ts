import type { Moment } from 'moment';

export const DEFAULT_MEETING_MINUTES = 60;

export const meetingMinutes = (start: Moment | null, end: Moment | null): number | undefined =>
	(start?.isValid() && end?.isValid() && end.isAfter(start) ? end.diff(start, 'minutes') : undefined);

export const endAfter = (start: Moment | null, minutes: number): Moment | undefined =>
	(start?.isValid() ? start.clone().add(minutes, 'minutes') : undefined);
