import SipSignIn from './SipSignIn';
import SipSignOut from './SipSignOut';

// The pages of a SIP room system's remote control under one address, which a room then cannot have:
// /sip-login?gw=<id> signs in for the room system, /sip-login?signout logs this browser out.
const SipLogin = (): React.JSX.Element => (new URLSearchParams(window.location.search).has('signout') ? <SipSignOut /> : <SipSignIn />);

export default SipLogin;
