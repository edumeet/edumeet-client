import { useEffect, useState } from 'react';
import { Button, CircularProgress, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { RawStyledDialog } from '../../components/genericdialog/GenericDialog';
import { logoutLabel, sipSignOutDoneLabel, sipSignOutTitleLabel } from '../../components/translated/translatedComponents';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { logoutInThisTab } from '../../store/actions/permissionsActions';
import edumeetConfig from '../../utils/edumeetConfig';
import { gatewayAddress, openedFromGateway } from '../../utils/sipSignIn';

// Opened in a tab of its own by the remote control of a SIP room system when the person logs out there:
// logs this browser out of eduMEET and of the identity provider, as Log out does, and the tab closes.
const SipSignOut = (): React.JSX.Element => {
	const dispatch = useAppDispatch();

	useAppSelector((state) => state.settings.locale);
	const gatewayUrl = gatewayAddress(edumeetConfig.sipGatewayUrl);
	const available = Boolean(gatewayUrl && edumeetConfig.loginEnabled && edumeetConfig.managementUrl);
	// The Log out of the remote control was the click. Opened from anywhere else, the page asks for one.
	const [ confirmed, setConfirmed ] = useState(() => !available || openedFromGateway(gatewayUrl, document.referrer));
	const [ closeRefused, setCloseRefused ] = useState(false);

	useEffect(() => {
		if (!confirmed) return;

		const close = (): void => {
			window.close();
			setTimeout(() => setCloseRefused(true), 1000);
		};

		if (!available) return close();

		dispatch(logoutInThisTab()).then((leaving) => {
			if (!leaving) close();
		});
	}, [ confirmed, available, dispatch ]);

	return (
		<RawStyledDialog open>
			<DialogTitle>{confirmed ? sipSignOutTitleLabel() : logoutLabel()}</DialogTitle>
			{ confirmed &&
				<DialogContent>
					{ closeRefused ? <Typography>{sipSignOutDoneLabel()}</Typography> : <CircularProgress /> }
				</DialogContent>
			}
			{ !confirmed &&
				<DialogActions>
					<Button variant='contained' onClick={() => setConfirmed(true)}>{logoutLabel()}</Button>
				</DialogActions>
			}
		</RawStyledDialog>
	);
};

export default SipSignOut;
