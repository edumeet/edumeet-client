import { useEffect, useState } from 'react';
import { Button, CircularProgress, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { RawStyledDialog } from '../../components/genericdialog/GenericDialog';
import {
	cancelLabel,
	loginLabel,
	sipSignInContinueLabel,
	sipSignInExplanationLabel,
	sipSignInHandingOverLabel,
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
import {
	RoomSystemCall,
	gatewayAddress,
	gatewayIdFrom,
	handOverSignIn,
	openedFromGateway,
	readRoomSystemCall,
	remoteAddress
} from '../../utils/sipSignIn';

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
	// From the login (only this page's own login tab can send one) until the browser leaves for the SIP gateway.
	const [ handingOver, setHandingOver ] = useState(false);
	// Opened from the remote control, the login is the confirmation. Opened from anywhere else (a link, another
	// site), the person confirms with Continue after the login.
	const [ fromRemote ] = useState(() => openedFromGateway(gatewayUrl, document.referrer));

	useEffect(() => {
		// Back from the remote control, the browser may show this page as it was left.
		const restored = (event: PageTransitionEvent): void => {
			if (event.persisted) setHandingOver(false);
		};

		window.addEventListener('pageshow', restored);

		return () => window.removeEventListener('pageshow', restored);
	}, []);

	useEffect(() => {
		if (!available || !gatewayUrl || !gwId) return;

		dispatch(checkJWT());
		readRoomSystemCall(gatewayUrl, gwId).then((found) => setCall(found ?? null));

		const listener = async (event: MessageEvent): Promise<void> => {
			const message = acceptLoginMessage(event, edumeetConfig.managementUrl);

			if (!message) return;
			if (message.idToken) localStorage.setItem('oidcIdToken', message.idToken);

			if (fromRemote) setHandingOver(true);

			if (await dispatch(signInWithToken(message.token)) && fromRemote) handOverSignIn(gatewayUrl, gwId, message.token);
			else setHandingOver(false);
		};

		window.addEventListener('message', listener);

		return () => window.removeEventListener('message', listener);
	}, [ available, gatewayUrl, gwId, fromRemote, dispatch ]);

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
				{ ready && handingOver &&
					<Typography sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
						<CircularProgress size={20} />{sipSignInHandingOverLabel()}
					</Typography>
				}
				{ ready && !handingOver && loggedIn && username && <Typography sx={{ mt: 2 }}>{sipSignInLoggedInAsLabel(username)}</Typography> }
			</DialogContent>
			{ (!available || call === null) &&
				<DialogActions>
					<Button onClick={() => window.history.back()}>{cancelLabel()}</Button>
				</DialogActions>
			}
			{ ready && !handingOver &&
				<DialogActions>
					<Button href={remoteAddress(gatewayUrl, gwId)}>{cancelLabel()}</Button>
					{ loggedIn && token ?
						<Button variant='contained' onClick={() => {
							setHandingOver(true);
							handOverSignIn(gatewayUrl, gwId, token);
						}}>{sipSignInContinueLabel()}</Button> :
						<Button variant='contained' onClick={() => dispatch(login())}>{loginLabel()}</Button>
					}
				</DialogActions>
			}
		</RawStyledDialog>
	);
};

export default SipSignIn;
