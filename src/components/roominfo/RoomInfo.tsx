import { useState } from 'react';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';
import { QRCode } from 'react-qrcode-logo';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import TopBarPopover from '../topbarpopover/TopBarPopover';
import { useAppSelector } from '../../store/hooks';
import { inviteUrl } from '../../utils/meetingToken';
import edumeetConfig from '../../utils/edumeetConfig';
import { Logger } from '../../utils/Logger';
import { attendanceKeptLabel, copiedRoomLabel, copyRoomLabel, meetingTimeLimitInfoLabel, roomInformationLabel } from '../translated/translatedComponents';

const logger = new Logger('RoomInfo');

const RoomInfo = (): React.JSX.Element | null => {
	useAppSelector((state) => state.settings.locale);
	const roomId = useAppSelector((state) => state.room.roomId);
	const meetingToken = useAppSelector((state) => state.me.meetingToken);
	const timeLimitMinutes = useAppSelector((state) => state.room.timeLimitMinutes);
	const timeLimitEndsAt = useAppSelector((state) => state.room.timeLimitEndsAt);
	const attendanceDays = useAppSelector((state) => state.room.attendanceDays);
	const [ anchorEl, setAnchorEl ] = useState<HTMLElement | null>(null);
	const [ copied, setCopied ] = useState(false);

	if (!roomId) return null;

	const link = inviteUrl(window.location.href, meetingToken);

	const copy = (): void => {
		navigator.clipboard.writeText(link).then(() => {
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
				{ edumeetConfig.qrCodeEnabled && (
					<Box sx={{ mt: 1 }}>
						<QRCode value={link} size={150} />
					</Box>
				)}
				{ timeLimitMinutes !== undefined && timeLimitEndsAt !== undefined && (
					<Typography variant='body2' sx={{ mt: 1 }}>
						{meetingTimeLimitInfoLabel(timeLimitMinutes, timeLimitEndsAt)}
					</Typography>
				)}
				{ attendanceDays !== undefined && (
					<Typography variant='body2' sx={{ mt: 1 }}>
						{attendanceKeptLabel(attendanceDays)}
					</Typography>
				)}
			</TopBarPopover>
		</>
	);
};

export default RoomInfo;
