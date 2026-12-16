import CloseIcon from '@mui/icons-material/Close';
import DeleteForever from '@mui/icons-material/DeleteForever';
import { Button } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { clearImageStorage } from '../../store/actions/meActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { uiActions } from '../../store/slices/uiSlice';
import GenericDialog from '../genericdialog/GenericDialog';
import { closeLabel, removeAllImagesLabel, selectVideoBackgroundLabel } from '../translated/translatedComponents';
import BackgroundPicker, { SelectedBackground } from './BackgroundPicker';
import UploadImageButton from './UploadFileButton';
import MediaPreview from '../mediapreview/MediaPreview';
import { BackgroundConfig, BackgroundType } from '../../utils/types';
import { loadVideoBackground, setVideoBackground, updateVideoSettings } from '../../store/actions/mediaActions';
import { ImageKeys } from '../../services/clientImageService';
import { meActions } from '../../store/slices/meSlice';

const toSelectedBackgroundFromVideo = (conf: BackgroundConfig | null): SelectedBackground | null => {
	if (!conf?.url) return null;

	return {
		imageName: ImageKeys.VIDEO_BACKGROUND,
		imageUrl: conf.url,
	};
};

/**
 * The preview inside the dialog. The join page, the lobby and the media settings behind the dialog show the same
 * preview, so this one leaves the microphone alone, and starts and stops the camera only when it was off.
 */
const DialogPreview = (): React.JSX.Element => {
	const previewRunning = useAppSelector((state) => Boolean(state.me.previewWebcamTrackId));
	const [ ownsPreview ] = useState(!previewRunning);

	return (
		<MediaPreview
			withControls={ false }
			startAudio={ false }
			stopAudio={ false }
			startVideo={ ownsPreview }
			stopVideo={ ownsPreview } />
	);
};

const VideoBackgroundDialog = (): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const videoBackgroundDialogOpen = useAppSelector((state) => state.ui.videoBackgroundDialogOpen);
	const videoBackground = useAppSelector((state) => state.me.videoBackgroundEffect);
	const applying = useRef(false);

	useEffect(() => {
		const checkForSavedBackground = async () => {
			await dispatch(loadVideoBackground());
		};

		checkForSavedBackground();

		return () => {
			dispatch(meActions.setVideoBackgroundEffectDisabled());
			dispatch(updateVideoSettings());
		};
	}, []);

	// The dialog can be open while blur is on, and blur does not depend on the images.
	const disableImageBackground = (): void => {
		if (videoBackground?.type !== BackgroundType.IMAGE) return;

		dispatch(meActions.setVideoBackgroundEffectDisabled());
		dispatch(updateVideoSettings());
	};

	const handleClearStorage = (): void => {
		dispatch(clearImageStorage());
		disableImageBackground();
	};

	// The dialog stays open until the chosen image is on. Its preview may be the only one (webcam menu), and closing
	// would stop that preview in the middle of the restart, which could leave the camera running afterwards.
	const handleSelectBackground = async (selected: SelectedBackground | null): Promise<void> => {
		if (applying.current) return;

		if (selected === null) disableImageBackground();

		if (selected?.imageName) {
			applying.current = true;

			try {
				await dispatch(setVideoBackground(selected.imageName));
			} finally {
				applying.current = false;
			}
		}

		dispatch(uiActions.setUi({ videoBackgroundDialogOpen: false }));
	};

	const handleCloseVideoBackgroundDialog = (): void => {
		if (applying.current) return;

		dispatch(uiActions.setUi({ videoBackgroundDialogOpen: false }));
	};

	return (
		<GenericDialog
			open={ videoBackgroundDialogOpen }
			onClose={ handleCloseVideoBackgroundDialog }
			maxWidth='md'
			title={ selectVideoBackgroundLabel() }
			content={
				<BackgroundPicker
					selectedBackground={ toSelectedBackgroundFromVideo(videoBackground) }
					setSelectedBackground={ (selected) => handleSelectBackground(selected) }
					showDefaultTile={false}>
					<DialogPreview />
				</BackgroundPicker>
			}
			actions={
				<>
					<UploadImageButton />
					<Button
						color='secondary'
						onClick={ handleClearStorage }
						size='small'
						startIcon={ <DeleteForever /> }
					>
						{ removeAllImagesLabel() }
					</Button>
					<Button
						onClick={ handleCloseVideoBackgroundDialog }
						size='small'
						startIcon={ <CloseIcon /> }
						variant='contained'
					>
						{closeLabel()}
					</Button>
				</>
			}
		/>
	);
};

export default VideoBackgroundDialog;
