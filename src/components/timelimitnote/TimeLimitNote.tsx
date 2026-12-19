import { useEffect } from 'react';
import { SnackbarKey, useSnackbar } from 'notistack';
import { useAppSelector } from '../../store/hooks';
import { timeLimitWarningDelay } from '../../utils/timeLimit';
import { meetingTimeLimitWarningLabel } from '../translated/translatedComponents';

const TimeLimitNote = (): null => {
	const { enqueueSnackbar, closeSnackbar } = useSnackbar();
	const endsAt = useAppSelector((state) => state.room.timeLimitEndsAt);

	useEffect(() => {
		if (endsAt === undefined) return;

		let key: SnackbarKey | undefined;
		const timer = setTimeout(() => {
			key = enqueueSnackbar(meetingTimeLimitWarningLabel(), { variant: 'warning', persist: true });
		}, timeLimitWarningDelay(endsAt, Date.now()));

		return () => {
			clearTimeout(timer);
			if (key !== undefined) closeSnackbar(key);
		};
	}, [ endsAt ]);

	return null;
};

export default TimeLimitNote;
