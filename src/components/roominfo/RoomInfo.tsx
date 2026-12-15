import { useState } from 'react';
import { Button, IconButton, Tooltip, Typography } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import TopBarPopover from '../topbarpopover/TopBarPopover';
import { useAppSelector } from '../../store/hooks';
import { inviteUrl } from '../../utils/meetingToken';
import { Logger } from '../../utils/Logger';
import { copiedRoomLabel, copyRoomLabel, roomInformationLabel } from '../translated/translatedComponents';

const logger = new Logger('RoomInfo');

const RoomInfo = (): React.JSX.Element | null => {
	useAppSelector((state) => state.settings.locale);
	const roomId = useAppSelector((state) => state.room.roomId);
	const meetingToken = useAppSelector((state) => state.me.meetingToken);
	const [ anchorEl, setAnchorEl ] = useState<HTMLElement | null>(null);
	const [ copied, setCopied ] = useState(false);

	if (!roomId) return null;

	const copy = (): void => {
		navigator.clipboard.writeText(inviteUrl(window.location.href, meetingToken)).then(() => {
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		}, (error) => logger.warn('copying the meeting link failed [error:%o]', error));
	};

	return (
		<>
			<Tooltip title={<span dir='auto'>{roomId}</span>}>
				<IconButton
					aria-label={roomInformationLabel()}
					size='small'
					color='inherit'
					onClick={(event) => setAnchorEl(event.currentTarget)}
				>
					<InfoOutlinedIcon />
				</IconButton>
			</Tooltip>
			<TopBarPopover anchorEl={anchorEl} onClose={() => setAnchorEl(null)}>
				<Typography dir='auto' sx={{ fontWeight: 'bold', overflowWrap: 'anywhere' }}>
					{roomId}
				</Typography>
				<Typography variant='caption' color='text.secondary' sx={{ display: 'block', overflowWrap: 'anywhere' }}>
					{inviteUrl(window.location.href)}
				</Typography>
				<Button size='small' sx={{ mt: 1, ml: -1 }} onClick={copy} disabled={copied}>
					{copied ? copiedRoomLabel() : copyRoomLabel()}
				</Button>
			</TopBarPopover>
		</>
	);
};

export default RoomInfo;
