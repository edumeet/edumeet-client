import { useEffect, useState } from 'react';
import { CircularProgress, DialogContent, DialogTitle, Typography } from '@mui/material';
import { RawStyledDialog } from '../../components/genericdialog/GenericDialog';
import { sipSignOutDoneLabel, sipSignOutTitleLabel } from '../../components/translated/translatedComponents';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { logoutInThisTab } from '../../store/actions/permissionsActions';
import edumeetConfig from '../../utils/edumeetConfig';
import { gatewayAddress } from '../../utils/sipSignIn';

// Opened in a tab of its own by the remote control of a SIP room system when the person logs out there:
// logs this browser out of eduMEET and of the identity provider, as Log out does, and the tab closes.
const SipSignOut = (): React.JSX.Element => {
	const dispatch = useAppDispatch();

	useAppSelector((state) => state.settings.locale);
	const [ closeRefused, setCloseRefused ] = useState(false);

	useEffect(() => {
		const available = Boolean(gatewayAddress(edumeetConfig.sipGatewayUrl) && edumeetConfig.loginEnabled && edumeetConfig.managementUrl);
		const close = (): void => {
			window.close();
			setTimeout(() => setCloseRefused(true), 1000);
		};

		if (!available) return close();

		dispatch(logoutInThisTab()).then((leaving) => {
			if (!leaving) close();
		});
	}, [ dispatch ]);

	return (
		<RawStyledDialog open>
			<DialogTitle>{sipSignOutTitleLabel()}</DialogTitle>
			<DialogContent>
				{ closeRefused ? <Typography>{sipSignOutDoneLabel()}</Typography> : <CircularProgress /> }
			</DialogContent>
		</RawStyledDialog>
	);
};

export default SipSignOut;
