import { AccountCircle, Lock } from '@mui/icons-material';
import { Alert, Box, CircularProgress, Link, Typography } from '@mui/material';
import { useState } from 'react';
import AudioInputChooser from '../../components/devicechooser/AudioInputChooser';
import VideoInputChooser from '../../components/devicechooser/VideoInputChooser';
import MediaPreview from '../../components/mediapreview/MediaPreview';
import GenericDialog from '../../components/genericdialog/GenericDialog';
import TextInputField from '../../components/textinputfield/TextInputField';
import { roomLockedLabel, yourNameLabel, imprintLabel, privacyLabel } from '../../components/translated/translatedComponents';
import { setDisplayName } from '../../store/actions/meActions';
import {
	useAppDispatch,
	useAppSelector,
	useNotifier,
} from '../../store/hooks';
import PrecallTitle from '../../components/precalltitle/PrecallTitle';
import RoomName from '../../components/roomname/RoomName';
import LanguageSelector from '../../components/languageselector/LanguageSelector';
import { ChooserDiv } from '../../components/devicechooser/DeviceChooser';
import AudioOutputChooser from '../../components/devicechooser/AudioOutputChooser';
import { canSelectAudioOutput } from '../../store/selectors';
import edumeetConfig from '../../utils/edumeetConfig';

const Lobby = (): React.JSX.Element | null => {
	useNotifier();

	const dispatch = useAppDispatch();
	const headless = useAppSelector((state) => state.room.headless);
	const roomId = useAppSelector((state) => state.room.roomId);
	const displayName = useAppSelector((state) => state.settings.displayName);
	const [ localDisplayName, setLocalDisplayName ] = useState(displayName);
	const showAudioOutputChooser = useAppSelector(canSelectAudioOutput);
	const audioMuted = useAppSelector((state) => state.me.audioMuted);
	const videoMuted = useAppSelector((state) => state.me.videoMuted);

	// Labels are read from intl when rendering; the language button at the bottom can change it.
	useAppSelector((state) => state.settings.locale);

	const handleDisplayNameChange = () => {
		dispatch(setDisplayName(
			(localDisplayName?.trim() ? localDisplayName : localDisplayName?.trim()) || 'Guest'
		));
	};

	const privacyUrl = edumeetConfig.privacyUrl ?? '';
	const imprintUrl = edumeetConfig.imprintUrl ?? '';

	if (headless) return null;

	return (
		<GenericDialog
			precallTitleBackground={true}
			title={ <PrecallTitle /> }
			content={
				<>
					<Alert
						severity='info'
						icon={<Lock />}
						action={<CircularProgress size={20} color='inherit' sx={{ alignSelf: 'center', mr: 1 }} />}
						sx={{ mb: 1, alignItems: 'center', fontWeight: 'medium' }}
					>
						{roomId && <RoomName name={roomId} variant='title' />}
						{roomLockedLabel()}
					</Alert>
					<MediaPreview startAudio={!audioMuted} startVideo={!videoMuted} stopAudio={false} stopVideo={false} />
					<AudioInputChooser />
					{showAudioOutputChooser && <AudioOutputChooser /> }
					<VideoInputChooser withBackground />
					<ChooserDiv>
						<TextInputField
							label={yourNameLabel()}
							value={localDisplayName ?? 'Guest'}
							setValue={setLocalDisplayName}
							startAdornment={<AccountCircle />}
							onBlur={handleDisplayNameChange}
						/>
					</ChooserDiv>
				</>
			}
			actions={
				<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
					<Box sx={{ display: 'flex' }}>
						{imprintUrl.trim() !== '' && (
							<Link href={imprintUrl} target="_blank" color="inherit" underline="none">
								<Typography variant="body2">{ imprintLabel() }</Typography>
							</Link>
						)}
						{privacyUrl.trim() !== '' && (
							<Link href={privacyUrl} target="_blank" color="inherit" underline="none" style={{ marginInlineStart: '16px' }}>
								<Typography variant="body2">{ privacyLabel() }</Typography>
							</Link>
						)}
					</Box>
					<Box sx={{ mt: 1 }}>
						<LanguageSelector compact />
					</Box>
				</Box>
			}
		/>
	);
};

export default Lobby;
