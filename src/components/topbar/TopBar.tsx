import { AppBar, Box, Chip, Popover, Toolbar, Typography, useMediaQuery } from '@mui/material';
import { styled, useTheme } from '@mui/material/styles';
import { useEffect, useState } from 'react';
import { useAppSelector, usePermissionSelector } from '../../store/hooks';
import { lobbyPeersLengthSelector, roomSessionCreationTimestampSelector, someoneIsRecordingSelector } from '../../store/selectors';
import RoomInfo from '../roominfo/RoomInfo';
import edumeetConfig from '../../utils/edumeetConfig';
import { permissions } from '../../utils/roles';
import LobbyButton from '../controlbuttons/LobbyButton';
import LockButton from '../controlbuttons/LockButton';
import FullscreenButton from '../controlbuttons/FullscreenButton';
import LoginButton from '../controlbuttons/LoginButton';
import SettingsButton from '../controlbuttons/SettingsButton';
import LeaveButton from '../textbuttons/LeaveButton';
import { formatDuration } from '../../utils/formatDuration';
import LogoutButton from '../controlbuttons/LogoutButton';
import RecordIcon from '../recordicon/RecordIcon';
import SavingRecordingIndicator from '../recordicon/SavingRecordingIndicator';
import ReceiveVideoIndicator from '../controlbuttons/ReceiveVideoIndicator';
import OwnProblemIndicator from '../rtpquality/OwnProblemIndicator';
import ConnectivityIndicator from '../connectivity/ConnectivityIndicator';
import CountdownTimerChip from '../countdowntimer/CountdownTimerChip';
import MoreIcon from '@mui/icons-material/MoreVert';
import ControlButton from '../controlbuttons/ControlButton';
import E2eeIndicator from '../e2eeindicator/E2eeIndicator';
import AttendanceIndicator from '../attendance/AttendanceIndicator';
import BotsIndicator from '../botsindicator/BotsIndicator';
import BotJobIcons from '../botjobicons/BotJobIcons';

interface TopBarProps {
	fullscreenEnabled: boolean;
	fullscreen: boolean;
	onFullscreen: () => void;
}

const StyledChip = styled(Chip)({
	color: 'white',
	backgroundColor: 'rgba(128, 128, 128, 0.5)',
});

const StyledAppBar = styled(AppBar)(({ theme }) => ({
	backgroundColor: theme.appBarColor,
	color: theme.appBarTextColor,
	...(theme.appBarFloating && {
		top: 4,
		left: 4,
		width: 'calc(100% - 8px)',
		borderRadius: theme.roundedness,
	}),
	'& .MuiToolbar-root': {
		minHeight: 40,
		paddingLeft: theme.spacing(1),
		paddingRight: theme.spacing(1),
	},
	'& .MuiIconButton-root': {
		color: theme.appBarIconColor,
	},
	'& .MuiSvgIcon-root': {
		color: theme.appBarIconColor,
	}
}));
const StyledBox = styled(Box)(() => ({
	color: 'white',
	backgroundColor: 'rgba(0, 0, 0, 0.4)',
}));

const LogoImg = styled('img')(({ theme }) => ({
	display: 'none',
	marginLeft: theme.spacing(1),
	marginRight: theme.spacing(1),
	maxWidth: 200,
	maxHeight: 32,
	height: 32,
	[theme.breakpoints.up('sm')]: {
		display: 'block'
	}
}));

interface TopBarDivProps {
	gap?: number;
	grow?: number;
	marginRight?: number;
	marginLeft?: number;
}

const TopBarDiv = styled('div')<TopBarDivProps>(({ theme, gap = 0, grow = 0, marginRight = 0, marginLeft = 0 }) => ({
	display: 'flex',
	marginRight: theme.spacing(marginRight),
	marginLeft: theme.spacing(marginLeft),
	gap: theme.spacing(gap),
	flexGrow: grow,
	alignItems: 'center',
	justifyContent: 'center'
}));

const TopBar = ({ fullscreenEnabled, fullscreen, onFullscreen }: TopBarProps): React.JSX.Element => {
	const logo = useAppSelector((state) => state.room.logo) || edumeetConfig.theme.appBarLogo;
	const canLock = usePermissionSelector(permissions.CHANGE_ROOM_LOCK);
	const canPromote = usePermissionSelector(permissions.PROMOTE_PEER);
	const loginEnabled = useAppSelector((state) => state.permissions.loginEnabled);
	const lobbyPeersLength = useAppSelector(lobbyPeersLengthSelector);
	const roomCreationTimestamp = useAppSelector(roomSessionCreationTimestampSelector);
	const [ meetingDuration, setMeetingDuration ] = useState<number>(0);
	const loggedIn = useAppSelector((state) => state.permissions.loggedIn);
	const someoneIsRecording = useAppSelector(someoneIsRecordingSelector);
	const e2eeEnabled = useAppSelector((state) => state.room.e2eeEnabled);
	const headless = useAppSelector((state) => state.room.headless);

	useEffect(() => {
		if (roomCreationTimestamp) {
			const interval = 1000;
			let expected = Date.now() + interval;

			const driftAwareTimer = () => {
				const dt = Date.now() - expected;

				expected += interval;
				setMeetingDuration(Date.now() - roomCreationTimestamp);
				setTimeout(driftAwareTimer, Math.max(0, interval - dt));
			};

			const computeDuration = setTimeout(driftAwareTimer, interval);

			return () => clearTimeout(computeDuration);
		}
	}, []);

	const theme = useTheme();
	const isSm = useMediaQuery(theme.breakpoints.down('sm'));
	const [ anchorEl, setAnchorEl ] = useState<HTMLButtonElement | null>(null);

	const open = Boolean(anchorEl);
	const id = open ? 'simple-popover' : undefined;

	const handleClose = () => {
		setAnchorEl(null);
	};

	// Effect to call onClose when the screen is no longer narrow (isSm is false)
	useEffect(() => {
		if (!isSm && open) {
			handleClose?.(); // Safely call onClose if it exists
		}
	}, [ isSm, open, handleClose ]);
	const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
		setAnchorEl(event.currentTarget);
	};

	const menuItems = <>{ fullscreenEnabled && <FullscreenButton type='iconbutton' fullscreen={fullscreen} onClick={onFullscreen} /> }
		<SettingsButton type='iconbutton' />
		{ canLock && <LockButton type='iconbutton' /> }
		{ loginEnabled && (loggedIn ? <LogoutButton type='iconbutton' /> : <LoginButton type='iconbutton' />) }</>;

	const isEnabled = useAppSelector((state) => state.room.countdownTimer.isEnabled);

	return (
		<StyledAppBar position='fixed'>
			<Toolbar variant='dense'>
				<TopBarDiv marginLeft={1}>
					{ logo ?
						<LogoImg alt='Logo' src={ logo }/>
						:
						<Typography variant='h6' noWrap color='inherit'>
							{ edumeetConfig.title }
						</Typography>
					}
				</TopBarDiv>
				<TopBarDiv grow={1} />
				{ !headless && <TopBarDiv marginRight={1}>
					{ !isSm && <RoomInfo /> }
					{ someoneIsRecording && <RecordIcon color='error' /> }
					<BotJobIcons />
					<SavingRecordingIndicator />
					{ !isSm && e2eeEnabled && <E2eeIndicator /> }
					{ !isSm && <AttendanceIndicator /> }
					<ConnectivityIndicator />
					<OwnProblemIndicator />
					<ReceiveVideoIndicator />
					{ canPromote && lobbyPeersLength > 0 && <LobbyButton type='iconbutton' /> }
					<Box sx={{ display: { xs: 'block', sm: 'none' } }}>
						<ControlButton type='iconbutton' onClick={handleClick} >
							<MoreIcon />
						</ControlButton>
					</Box>
					<Popover
						id={id}
						open={open && isSm}
						anchorEl={anchorEl}
						onClose={handleClose}
						anchorOrigin={{
							vertical: 'bottom',
							horizontal: 'center',
						}}
						transformOrigin={{
							vertical: 'top',
							horizontal: 'center',
						}}
						slotProps={{
							paper: {
								sx: { backgroundColor: 'transparent', boxShadow: 'none' },
							},
						}}
					>
						<StyledBox sx={{ display: 'flex', alignItems: 'center', gap: 1, padding: 1 }}>
							<RoomInfo />
							{ e2eeEnabled && <E2eeIndicator /> }
							<AttendanceIndicator />
							{menuItems}
						</StyledBox>
					</Popover>

					<Box sx={{ display: { xs: 'none', sm: 'flex' } }}>
						{menuItems}
					</Box>
				</TopBarDiv> }
				{ !headless && <BotsIndicator /> }
				<TopBarDiv marginRight={1}>
					<StyledChip size='small' label={ formatDuration(meetingDuration) } />
				</TopBarDiv>
				{
					(edumeetConfig.countdownTimerEnabled && isEnabled) && <TopBarDiv marginRight={1}>
						<CountdownTimerChip />
					</TopBarDiv>
				}
				{ !headless && <LeaveButton /> }
			</Toolbar>
		</StyledAppBar>
	);
};

export default TopBar;
