import { useEffect } from 'react';
import { Button, IconButton } from '@mui/material';
import { Close } from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { nativeAppActions } from '../../store/slices/nativeAppSlice';
import { toggleMic } from '../../store/actions/mediaActions';
import { microphoneOffAfterPhoneCallLabel, turnOnLabel } from '../translated/translatedComponents';

const PhoneCallNote = (): null => {
	const dispatch = useAppDispatch();
	const { enqueueSnackbar, closeSnackbar } = useSnackbar();
	const show = useAppSelector((state) => state.nativeApp.micOffForCall && !state.nativeApp.held);

	useEffect(() => {
		if (!show) return;

		const key = enqueueSnackbar(microphoneOffAfterPhoneCallLabel(), {
			variant: 'info',
			persist: true,
			action: () => (
				<>
					<Button color='inherit' onClick={() => dispatch(toggleMic())}>
						{ turnOnLabel() }
					</Button>
					<IconButton onClick={() => dispatch(nativeAppActions.setMicOffForCall(false))}>
						<Close />
					</IconButton>
				</>
			)
		});

		return () => closeSnackbar(key);
	}, [ show ]);

	return null;
};

export default PhoneCallNote;
