import { useAppDispatch, useAppSelector, useDeviceSelector, usePermissionSelector } from '../../store/hooks';
import { permissions } from '../../utils/roles';
import { uiActions } from '../../store/slices/uiSlice';
import MediaControls from '../../components/mediacontrols/MediaControls';
import MicButton from '../../components/controlbuttons/MicButton';
import WebcamButton from '../../components/controlbuttons/WebcamButton';
import ScreenshareButton from '../../components/controlbuttons/ScreenshareButton';
import RaiseHandButton from '../controlbuttons/RaiseHandButton';
import { makeDeviceTypeSelector } from '../../store/selectors';
import ParticipantsButton from '../controlbuttons/ParticipantsButton';
import ChatButton from '../controlbuttons/ChatButton';
import FloatingMenu from '../floatingmenu/FloatingMenu';
import { useEffect, useMemo, useRef, useState } from 'react';
import ParticipantList from '../participantlist/ParticipantList';
import Chat from '../chat/Chat';
import { styled, useTheme } from '@mui/material/styles';
import { Box } from '@mui/material';
import ExtraVideo from '../menuitems/ExtraVideo';
import Transcription from '../menuitems/Transcription';
import Filesharing from '../menuitems/Filesharing';
import Recording from '../menuitems/Recording';
import BotJob from '../menuitems/BotJob';
import BotJobStop from '../menuitems/BotJobStop';
import { botJobMenuEntries } from '../../utils/botJobs';
import edumeetConfig from '../../utils/edumeetConfig';
import Drawing from '../menuitems/Drawing';
import MoreButton from '../controlbuttons/MoreButton';
import SwitchCameraButton from '../controlbuttons/SwitchCameraButton';
import Invite from '../menuitems/Invite';
import Minimize from '../menuitems/Minimize';
import Help from '../menuitems/Help';

interface ContainerProps {
	height: string;
	width?: string;
}

const Container = styled(Box)<ContainerProps>(({ height, width }) => ({
	height,
	width,
	overflowY: 'auto',
}));

const ControlButtonsBar = (): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const theme = useTheme();
	const phoneLayout = useAppSelector(makeDeviceTypeSelector({ phone: true, tablet: false, computer: false }));
	const showSwitchCamera = useAppSelector(makeDeviceTypeSelector({ phone: true, tablet: true, computer: false }));
	const alwaysShowScreenShare = useAppSelector(makeDeviceTypeSelector({ phone: false, tablet: false, computer: true }));
	const showRecording = useAppSelector(makeDeviceTypeSelector({ phone: false, tablet: false, computer: true }));
	const canSwitchCamera = useDeviceSelector('videoinput').length > 1;
	const canShareScreen = useAppSelector((state) => state.me.canShareScreen);
	const inApp = useAppSelector((state) => state.nativeApp.inApp);
	const chatEnabled = useAppSelector((state) => state.room.chatEnabled);
	const filesharingEnabled = useAppSelector((state) => state.room.filesharingEnabled);
	const localRecordingEnabled = useAppSelector((state) => state.room.localRecordingEnabled);
	const canRecord = useAppSelector((state) => state.me.canRecord);
	const canTranscribe = useAppSelector((state) => state.me.canTranscribe);
	const canModerate = usePermissionSelector(permissions.MODERATE_ROOM);
	const loggedIn = useAppSelector((state) => state.permissions.loggedIn);
	const botProviders = useAppSelector((state) => state.botJobs.providers);
	const botJobs = useAppSelector((state) => state.botJobs.jobs);
	// Computed here rather than in the selector, which would give new objects on every store change.
	const botEntries = useMemo(() => botJobMenuEntries(botProviders, botJobs), [ botProviders, botJobs ]);
	const drawingEnabled = useAppSelector((state) => state.drawing.drawingEnabled); // eslint-disable-line
	const raiseHandEnabled = useAppSelector((state) => state.room.raiseHandEnabled);
	const reactionsEnabled = useAppSelector((state) => state.room.reactionsEnabled);
	const chatOpen = useAppSelector((state) => state.ui.chatOpen);
	const activeChatThread = useAppSelector((state) => state.ui.activeChatThread);

	const [ participantListAnchorEl, setParticipantAnchorEl ] = useState<HTMLElement | null>();
	const isParticipantListOpen = Boolean(participantListAnchorEl);
	const handleParticipantListClose = () => setParticipantAnchorEl(null);

	const [ chatAnchorEl, setChatAnchorEl ] = useState<HTMLElement | null>();
	const isChatOpen = Boolean(chatAnchorEl);
	const handleChatClose = () => {
		setChatAnchorEl(null);

		if (chatOpen) dispatch(uiActions.setUi({ chatOpen: false }));
	};

	const chatButtonRef = useRef<HTMLDivElement>(null);

	// On phones the chat lives in a popover owned by this component, so opening a
	// private chat from the participant list has to anchor that popover here.
	useEffect(() => {
		if (!phoneLayout || !chatOpen || !activeChatThread) return;

		setParticipantAnchorEl(null);
		setChatAnchorEl(chatButtonRef.current);
	}, [ phoneLayout, chatOpen, activeChatThread ]);

	const [ moreAnchorEl, setMoreAnchorEl ] = useState<HTMLElement | null>();
	const isMoreOpen = Boolean(moreAnchorEl);
	const handleMoreClose = () => setMoreAnchorEl(null);

	const switchCameraShown = showSwitchCamera && canSwitchCamera;
	const screenShareShown = alwaysShowScreenShare || canShareScreen;
	// Buttons are 40 px wide; on a narrow phone the gaps shrink so that all of them fit, with 12 px to spare on each side.
	const phoneButtons = 4 + Number(switchCameraShown) + Number(screenShareShown) + Number(chatEnabled);
	const phoneGap = `clamp(${theme.spacing(0.5)}, calc((100vw - ${(phoneButtons * 40) + 24}px) / ${phoneButtons - 1}), ${theme.spacing(2)})`;

	return (
		<>
			<MediaControls
				orientation='horizontal'
				horizontalPlacement='center'
				verticalPlacement='bottom'
				autoHide={ false }
				fullsize={ false }
				gap={ phoneLayout ? phoneGap : undefined }
			>
				<MicButton offColor='error' toolTipLocation='bottom' />
				<WebcamButton offColor='error' toolTipLocation='bottom' />
				{ switchCameraShown && <SwitchCameraButton toolTipLocation='bottom' /> }
				{ screenShareShown && <ScreenshareButton toolTipLocation='bottom' /> }
				{ !phoneLayout && (raiseHandEnabled || reactionsEnabled) && <RaiseHandButton toolTipLocation='bottom' /> }
				{ !phoneLayout && <ParticipantsButton toolTipLocation='bottom' onColor='primary' /> }
				{ phoneLayout && <ParticipantsButton onClick={(event) => setParticipantAnchorEl(event.currentTarget)} toolTipLocation='bottom' /> }
				{ !phoneLayout && chatEnabled && <ChatButton toolTipLocation='bottom' onColor='primary' /> }
				{ phoneLayout && chatEnabled &&
					<Box ref={chatButtonRef} sx={{ display: 'flex' }}>
						<ChatButton onClick={(event) => setChatAnchorEl(event.currentTarget)} toolTipLocation='bottom' />
					</Box>
				}
				<MoreButton onClick={(event) => setMoreAnchorEl(event.currentTarget)} toolTipLocation='bottom' />
			</MediaControls>
			{ phoneLayout &&
				<FloatingMenu
					anchorEl={participantListAnchorEl}
					open={isParticipantListOpen}
					onClose={handleParticipantListClose}
					anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
					transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
				>
					<Container height='80vh' width='90vw'>
						<ParticipantList />
					</Container>
				</FloatingMenu>
			}
			{ chatEnabled && phoneLayout &&
				<FloatingMenu
					anchorEl={chatAnchorEl}
					open={isChatOpen}
					onClose={handleChatClose}
					anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
					transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
				>
					<Container height='80vh' width='90vw'>
						<Chat />
					</Container>
				</FloatingMenu>
			}
			<FloatingMenu
				anchorEl={moreAnchorEl}
				open={isMoreOpen}
				onClose={handleMoreClose}
				anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
				transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
			>
				{ inApp && <Invite onClick={handleMoreClose} /> }
				{ inApp && <Minimize onClick={handleMoreClose} /> }
				<ExtraVideo onClick={handleMoreClose} />
				{ /* <ExtraAudio onClick={handleMoreClose} /> */ }
				{ filesharingEnabled && <Filesharing onClick={handleMoreClose} /> }
				{ canTranscribe && <Transcription onClick={handleMoreClose} /> }
				{ showRecording && localRecordingEnabled && canRecord && <Recording onClick={handleMoreClose} /> }
				{ canModerate && edumeetConfig.loginEnabled && botEntries.map(({ type, stopJobId }) => (stopJobId ?
					loggedIn && <BotJobStop key={type} type={type} jobId={stopJobId} onClick={handleMoreClose} /> :
					<BotJob key={type} type={type} onClick={handleMoreClose} />
				)) }
				{ !phoneLayout && <Drawing onClick={handleMoreClose} /> }
				{ phoneLayout && <Help onClick={handleMoreClose} /> }
			</FloatingMenu>
		</>
	);
};

export default ControlButtonsBar;
