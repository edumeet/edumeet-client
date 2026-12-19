import { useEffect, useState } from 'react';
import fscreen from 'fscreen';
import Settings from '../../components/settingsdialog/SettingsDialog';
import TopBar from '../../components/topbar/TopBar';
import FullscreenVideo from '../../components/fullscreenvideo/FullscreenVideo';
import WindowedVideo from '../../components/windowedvideo/WindowedVideo';
import AudioPeers from '../../components/audiopeers/AudioPeers';
import AudioPlaybackAlert from '../../components/audioplaybackalert/AudioPlaybackAlert';
import RoomBanner from '../../components/roombanner/RoomBanner';
import BackgroundSelectDialog from '../../components/backgroundselectdialog/BackgroundSelectDialog';
import LobbyDialog from '../../components/lobbydialog/LobbyDialog';
import FilesharingDialog from '../../components/filesharingdialog/FilesharingDialog';
import ExtraVideoDialog from '../../components/extravideodialog/ExtraVideoDialog';
import PermissionsDialog from '../../components/permissionsdialog/PermissionsDialog';
import Help from '../../components/helpdialog/HelpDialog';
import BotJobDialog from '../../components/botjobdialog/BotJobDialog';
import ConnectivityDialog from '../../components/connectivity/ConnectivityDialog';
import MainContent from '../../components/maincontent/MainContent';
import SpeakingBanner from '../../components/speakingbanner/SpeakingBanner';
import HelpButton from '../../components/controlbuttons/HelpButton';
import PhoneCallNote from '../../components/phonecallnote/PhoneCallNote';
import TimeLimitNote from '../../components/timelimitnote/TimeLimitNote';
import { useNotifier, useAppSelector, useAppDispatch } from '../../store/hooks';
import { makeDeviceTypeSelector } from '../../store/selectors';
import moment from 'moment';

import { roomActions } from '../../store/slices/roomSlice';

const Room = (): React.JSX.Element => {
	const headless = useAppSelector((state) => state.room.headless);
	const phoneLayout = useAppSelector(makeDeviceTypeSelector({ phone: true, tablet: false, computer: false }));
	const inApp = useAppSelector((state) => state.nativeApp.inApp);

	useNotifier();

	const [ isFullscreen, setFullscreen ] = useState(false);

	useEffect(() => {
		if (fscreen.fullscreenEnabled)
			fscreen.addEventListener('fullscreenchange', handleFullscreenChange);

		return () => {
			if (fscreen.fullscreenEnabled)
				fscreen.removeEventListener('fullscreenchange', handleFullscreenChange);
		};
	}, []);

	const handleToggleFullscreen = () => {
		if (fscreen.fullscreenElement)
			fscreen.exitFullscreen();
		else
			fscreen.requestFullscreen(document.documentElement);
	};

	const handleFullscreenChange = () => setFullscreen(fscreen.fullscreenElement !== null);

	const remainingTime = useAppSelector((state) => state.room.countdownTimer.remainingTime);
	const isStarted = useAppSelector((state) => state.room.countdownTimer.isStarted);
	const dispatch = useAppDispatch();

	useEffect(() => {

		if (isStarted) {

			const _countdownTimerRef = setInterval(() => {
				let remainingTimeUnix = moment(`1000-01-01 ${remainingTime}`).unix();

				remainingTimeUnix--;

				const remainingTimeString = moment.unix(remainingTimeUnix).format('HH:mm:ss');

				dispatch(roomActions.setCountdownTimerRemainingTime(remainingTimeString));

			}, 1000);
			
			return () => { clearInterval(_countdownTimerRef); };
		}

	}, [ isStarted, remainingTime, dispatch ]);

	return (
		<>
			<WindowedVideo />
			<AudioPeers />
			{ !headless && <AudioPlaybackAlert /> }
			{ !headless && <RoomBanner /> }
			<TopBar
				fullscreenEnabled={fscreen.fullscreenEnabled}
				fullscreen={isFullscreen}
				onFullscreen={handleToggleFullscreen}
			/>
			<MainContent />
			<FullscreenVideo />
			{ !headless && <SpeakingBanner /> }
			<BackgroundSelectDialog />
			{ !headless && <LobbyDialog /> }
			<Settings />
			<Help />
			<FilesharingDialog />
			<ExtraVideoDialog />
			<PermissionsDialog />
			<ConnectivityDialog />
			{ !headless && <BotJobDialog /> }
			{ !headless && !phoneLayout && <HelpButton type='iconbutton' /> }
			{ inApp && <PhoneCallNote /> }
			{ !headless && <TimeLimitNote /> }
		</>
	);
};

export default Room;
