import { useEffect, useRef, useState } from 'react';
import { Button, CircularProgress, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { RawStyledDialog } from '../../components/genericdialog/GenericDialog';
import {
	cancelLabel,
	loginLabel,
	sipSignInContinueLabel,
	sipSignInExplanationLabel,
	sipSignInLoggedInAsLabel,
	sipSignInNotAvailableLabel,
	sipSignInNotFoundLabel,
	sipSignInTitleLabel
} from '../../components/translated/translatedComponents';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { checkJWT, login, signInWithToken } from '../../store/actions/permissionsActions';
import { getUserData } from '../../store/actions/managementActions';
import { managamentActions } from '../../store/slices/managementSlice';
import { acceptLoginMessage } from '../../utils/loginMessage';
import edumeetConfig from '../../utils/edumeetConfig';
import { RoomSystemCall, gatewayAddress, gatewayIdFrom, handOverSignIn, readRoomSystemCall, remoteAddress } from '../../utils/sipSignIn';

// Opened from the remote control of a SIP room system: the person signs in on this eduMEET with
// their phone, and after they confirm, the sign-in goes to the room system's browser.
const SipSignIn = (): React.JSX.Element => {
	const dispatch = useAppDispatch();

	useAppSelector((state) => state.settings.locale);
	const loggedIn = useAppSelector((state) => state.permissions.loggedIn);
	const token = useAppSelector((state) => state.permissions.token);
	const username = useAppSelector((state) => state.management.username);

	const gatewayUrl = gatewayAddress(edumeetConfig.sipGatewayUrl);
	const gwId = gatewayIdFrom(window.location.search);
	const available = Boolean(gatewayUrl && gwId && edumeetConfig.loginEnabled && edumeetConfig.managementUrl);

	// undefined while it is asked for, null when the SIP gateway does not know the call
	const [ call, setCall ] = useState<RoomSystemCall | null | undefined>(undefined);
	// A person who logs in here has seen which room system and room it is for: the login is the confirmation.
	const loginStarted = useRef(false);

	useEffect(() => {
		if (!available || !gatewayUrl || !gwId) return;

		dispatch(checkJWT());
		readRoomSystemCall(gatewayUrl, gwId).then((found) => setCall(found ?? null));

		const listener = async (event: MessageEvent): Promise<void> => {
			const message = acceptLoginMessage(event, edumeetConfig.managementUrl);

			if (!message) return;
			if (message.idToken) localStorage.setItem('oidcIdToken', message.idToken);

			const signedIn = await dispatch(signInWithToken(message.token));

			if (signedIn && loginStarted.current) handOverSignIn(gatewayUrl, gwId, message.token);
		};

		window.addEventListener('message', listener);

		return () => window.removeEventListener('message', listener);
	}, [ available, gatewayUrl, gwId, dispatch ]);

	useEffect(() => {
		if (!loggedIn || username) return;

		dispatch(getUserData()).then((data) => {
			const user = (data as { user?: { name?: string; email?: string } } | undefined)?.user;
			const name = user?.name || user?.email;

			if (name) dispatch(managamentActions.setUsername(name));
		});
	}, [ loggedIn, username, dispatch ]);

	const ready = available && gatewayUrl && gwId && call;

	return (
		<RawStyledDialog open scroll='body'>
			<DialogTitle>{sipSignInTitleLabel()}</DialogTitle>
			<DialogContent>
				{ !available && <Typography>{sipSignInNotAvailableLabel()}</Typography> }
				{ available && call === undefined && <CircularProgress /> }
				{ available && call === null && <Typography>{sipSignInNotFoundLabel()}</Typography> }
				{ ready && <Typography>{sipSignInExplanationLabel(call.name, call.room)}</Typography> }
				{ ready && loggedIn && username && <Typography sx={{ mt: 2 }}>{sipSignInLoggedInAsLabel(username)}</Typography> }
			</DialogContent>
			{ (!available || call === null) &&
				<DialogActions>
					<Button onClick={() => window.history.back()}>{cancelLabel()}</Button>
				</DialogActions>
			}
			{ ready &&
				<DialogActions>
					<Button href={remoteAddress(gatewayUrl, gwId)}>{cancelLabel()}</Button>
					{ loggedIn && token ?
						<Button variant='contained' onClick={() => handOverSignIn(gatewayUrl, gwId, token)}>{sipSignInContinueLabel()}</Button> :
						<Button variant='contained' onClick={() => {
							loginStarted.current = true;
							dispatch(login());
						}}>{loginLabel()}</Button>
					}
				</DialogActions>
			}
		</RawStyledDialog>
	);
};

export default SipSignIn;
