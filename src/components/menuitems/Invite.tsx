import { MenuItem } from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { MenuItemProps } from '../floatingmenu/FloatingMenu';
import MoreActions from '../moreactions/MoreActions';
import { inviteToMeetingLabel } from '../translated/translatedComponents';
import { sendToApp } from '../../utils/nativeApp';
import { inviteUrl } from '../../utils/meetingToken';
import { useAppSelector } from '../../store/hooks';

const Invite = ({
	onClick
}: MenuItemProps): React.JSX.Element => {
	const label = inviteToMeetingLabel();
	const meetingToken = useAppSelector((state) => state.me.meetingToken);

	return (
		<MenuItem
			aria-label={label}
			onClick={() => {
				onClick();

				sendToApp({ type: 'share', url: inviteUrl(window.location.href, meetingToken), title: label });
			}}
		>
			<PersonAddIcon />
			<MoreActions>
				{ label }
			</MoreActions>
		</MenuItem>
	);
};

export default Invite;
