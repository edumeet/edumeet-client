import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { startListeners, stopListeners } from './store/actions/startActions';
import { stopPreviewMic, stopPreviewWebcam } from './store/actions/mediaActions';
import { useAppDispatch, useAppSelector, usePermissionSelector } from './store/hooks';
import StyledBackground from './components/StyledBackground';
import Join from './views/join/Join';
import Lobby from './views/lobby/Lobby';
import Room from './views/room/Room';
import { sendFiles } from './store/actions/filesharingActions';
import { uiActions } from './store/slices/uiSlice';
import { roomActions } from './store/slices/roomSlice';
import { notificationsActions } from './store/slices/notificationsSlice';
import { stopRecording } from './store/actions/recordingActions';
import { leaveOnPageHide } from './store/actions/roomActions';
import { permissions } from './utils/roles';
import { SnackbarKey, SnackbarProvider, useSnackbar } from 'notistack';
import { IconButton } from '@mui/material';
import GlobalStyles from '@mui/material/GlobalStyles';
import { Close } from '@mui/icons-material';
import { meActions } from './store/slices/meSlice';
import edumeetConfig from './utils/edumeetConfig';
import VideoBackgroundDialog from './components/backgroundselectdialog/VideoBackgroundDialog';
import RecoverRecording from './components/recoverrecordingdialog/RecoverRecording';
import { useWakeLock } from './utils/useWakeLock';
import { useDocumentStatus } from './utils/documentStatus';
import { useBotStatusHook } from './utils/botStatusHook';
import { useRemovedMeetingHistoryEntry } from './utils/meetingHistory';
import { saveOpenedRoomName } from './utils/roomName';
import PipView from './components/pipview/PipView';
import { reloadingForUpdate } from './utils/staleBuild';

type AppParams = {
	id: string;
};

interface SnackbarCloseButtonProps {
	snackbarKey: SnackbarKey;
}

const SnackbarCloseButton = ({
	snackbarKey
}: SnackbarCloseButtonProps): React.JSX.Element => {
	const { closeSnackbar } = useSnackbar();

	return (
		<IconButton onClick={() => closeSnackbar(snackbarKey)}>
			<Close />
		</IconButton>
	);
};

const App = (): React.JSX.Element => {
	const roomBackgroundImage = useAppSelector((state) => state.room.backgroundImage);
	const userBackgroundImage = useAppSelector((state) => state.me.selectedDestop?.imageUrl);
	const dispatch = useAppDispatch();
	const roomState = useAppSelector((state) => state.room.state);
	const { id: roomName } = useParams<AppParams>() as AppParams;
	const id = roomName.toLowerCase();
	const hasFilesharingPermission = usePermissionSelector(permissions.SHARE_FILE);
	const headless = useAppSelector((state) => state.room.headless);
	const pip = useAppSelector((state) => state.nativeApp.pip);
	const onJoinPageEntry = useRemovedMeetingHistoryEntry(roomState);

	useWakeLock(roomState === 'joined' || roomState === 'lobby');
	useDocumentStatus();
	useBotStatusHook();
	
	useEffect(() => {
		dispatch(startListeners());
		saveOpenedRoomName(roomName);

		if (edumeetConfig.showRoomNameInTitle) {
			const title = edumeetConfig.title || 'edumeet';

			document.title = `${title} (${id})`;
		}
		
		return () => {
			dispatch(stopListeners());
			dispatch(stopPreviewMic());
			dispatch(stopPreviewWebcam());
			dispatch(roomActions.setState('new'));
		};
	}, []);

	useEffect(() => {
		if (roomState !== 'joined' && roomState !== 'lobby') return;

		const onBeforeUnload = (event: BeforeUnloadEvent) => {
			if (reloadingForUpdate()) return;

			event.preventDefault();
			event.returnValue = '';
		};

		const onPageHide = (event: PageTransitionEvent) => {
			if (event.persisted) return;

			dispatch(stopRecording(true));
			dispatch(leaveOnPageHide());
		};

		if (!headless) window.addEventListener('beforeunload', onBeforeUnload);
		window.addEventListener('pagehide', onPageHide);

		return () => {
			window.removeEventListener('beforeunload', onBeforeUnload);
			window.removeEventListener('pagehide', onPageHide);
		};
	}, [ roomState, headless ]);

	const handleFileDrop = (event: React.DragEvent<HTMLDivElement>): void => {
		event.preventDefault();

		if (roomState !== 'joined' || !hasFilesharingPermission) return;

		const droppedFiles = event.dataTransfer.files;

		if (droppedFiles?.length) {
			dispatch(uiActions.setUi({ filesharingOpen: true }));
			dispatch(sendFiles(droppedFiles));
		}
	};

	useEffect(() => {
		// A headless page stays on the background after leaving: the redirect would show
		// the join dialog to the recorder, or rejoin in a loop after a kick.
		if (roomState === 'left' && !headless && onJoinPageEntry) {
			// Load the page instead of navigate() + reload() to avoid
			// briefly mounting LandingPage/PrecallTitle (which triggers checkJWT)
			// before the reload fires, causing an in-flight fetch to be aborted
			// and the JWT to be incorrectly deleted from localStorage.
			if (edumeetConfig.keepRoomNameOnLeave) window.location.reload();
			else window.location.replace('/');
		}
	}, [ roomState, edumeetConfig.keepRoomNameOnLeave, headless, onJoinPageEntry ]);

	/**
	 * Surface a join error carried across the page reload (e.g. refused admission
	 * because the room mandates E2EE and this browser can't encrypt media).
	 */
	useEffect(() => {
		const msg = sessionStorage.getItem('edumeet.joinError');

		if (msg) {
			sessionStorage.removeItem('edumeet.joinError');
			dispatch(notificationsActions.enqueueNotification({
				message: msg,
				options: { variant: 'error', persist: true }
			}));
		}
	}, [ dispatch ]);

	/**
	 * Detect WebGL-support.
	 */
	useEffect(() => {
		const canvas = document.createElement('canvas');
		const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

		if (gl && gl instanceof WebGLRenderingContext) {
			dispatch(meActions.setWebGLSupport(true));
		} 
	}, []);

	return (
		<>
			<GlobalStyles styles={{ '.notistack-SnackbarContainer': { bottom: '60px !important' } }} />
			<SnackbarProvider action={ (snackbarKey: SnackbarKey) => <SnackbarCloseButton snackbarKey={snackbarKey} /> }>
				<StyledBackground
					onDrop={handleFileDrop}
					onDragOver={(event) => event.preventDefault()}
					backgroundimage={userBackgroundImage || roomBackgroundImage || edumeetConfig.theme.backgroundImage}
				>
					{ roomState === 'joined' ? <Room /> : roomState === 'lobby' ? <Lobby /> : roomState === 'new' && <Join roomId={id} /> }
				</StyledBackground>
			</SnackbarProvider>
			<VideoBackgroundDialog />
			{ !headless && <RecoverRecording notify /> }
			{ pip && <PipView /> }
		</>
	);
};

export default App;
