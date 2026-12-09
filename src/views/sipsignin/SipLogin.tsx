import { DialogContent, Typography } from '@mui/material';
import { RawStyledDialog } from '../../components/genericdialog/GenericDialog';
import { sipSignInNotAvailableLabel } from '../../components/translated/translatedComponents';
import { insideFrame } from '../../utils/sipSignIn';
import SipSignIn from './SipSignIn';
import SipSignOut from './SipSignOut';

// The pages of a SIP room system's remote control under one address, which a room then cannot have:
// /sip-login?gw=<id> signs in for the room system, /sip-login?signout logs this browser out.
const SipLogin = (): React.JSX.Element => {
	if (insideFrame()) {
		return (
			<RawStyledDialog open>
				<DialogContent><Typography>{sipSignInNotAvailableLabel()}</Typography></DialogContent>
			</RawStyledDialog>
		);
	}

	return new URLSearchParams(window.location.search).has('signout') ? <SipSignOut /> : <SipSignIn />;
};

export default SipLogin;
