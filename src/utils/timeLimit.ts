export const TIME_LIMIT_WARNING_MS = 60_000;

export const timeLimitWarningDelay = (endsAt: number, now: number): number =>
	Math.max(0, endsAt - now - TIME_LIMIT_WARNING_MS);
