import { useMediaQuery, useTheme } from '@mui/material';
import { useEffect, useState } from 'react';
import { updatePreviewWebcam, updateWebcam } from '../../store/actions/mediaActions';
import {
	useAppDispatch,
	useAppSelector,
	useDeviceSelector
} from '../../store/hooks';
import {
	noVideoDevicesLabel,
	selectVideoDeviceLabel,
	videoDeviceLabel
} from '../translated/translatedComponents';
import DeviceChooser, { ApplyButton, ChooserDiv } from './DeviceChooser';
import { settingsActions } from '../../store/slices/settingsSlice';
import VideoBackgroundChooser from './VideoBackgroundChooser';

interface VideoInputChooserProps {
	withBackground?: boolean;
	withConfirm?: boolean;
}

const VideoInputChooser = ({
	withBackground,
	withConfirm,
}: VideoInputChooserProps): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const webcamEnabled = useAppSelector((state) => state.me.webcamEnabled);
	const videoDevices = useDeviceSelector('videoinput');
	const videoInProgress = useAppSelector((state) => state.me.videoInProgress);
	const videoDevice = useAppSelector((state) => state.settings.selectedVideoDevice);
	const previewWebcamTrackId = useAppSelector((state) => state.me.previewWebcamTrackId);
	const [ selectedVideoDevice, setSelectedVideoDevice ] = useState(videoDevice);
	const theme = useTheme();
	const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

	const handleDeviceChange = (deviceId: string): void => {
		if (deviceId) {
			setSelectedVideoDevice(deviceId);

			if (!withConfirm) dispatch(settingsActions.setSelectedVideoDevice(deviceId));

			// On the join and lobby screens the preview is the camera's on/off state, so a camera that is off stays off.
			if (withConfirm || previewWebcamTrackId) dispatch(updatePreviewWebcam({ newDeviceId: deviceId }));
		}
	};

	const handleConfirm = (): void => {
		if (webcamEnabled) {
			dispatch(updateWebcam({ newDeviceId: selectedVideoDevice }));
		} else {
			dispatch(settingsActions.setSelectedVideoDevice(selectedVideoDevice));
		}
	};

	useEffect(() => {
		if (!withConfirm) setSelectedVideoDevice(videoDevice);
	}, [ videoDevice ]);

	return (
		<>
			<ChooserDiv>
				<DeviceChooser
					value={selectedVideoDevice ?? ''}
					setValue={handleDeviceChange}
					name={videoDeviceLabel()}
					devicesLabel={selectVideoDeviceLabel()}
					noDevicesLabel={noVideoDevicesLabel()}
					disabled={videoDevices.length < 2 || videoInProgress}
					devices={videoDevices}
					extraButtons={<>
						{ withConfirm && (selectedVideoDevice !== videoDevice) && (
							<ApplyButton
								onClick={handleConfirm}
								disabled={videoInProgress}
							/>
						)}
					</>}
				/>
				{ withBackground && !isPhone && <VideoBackgroundChooser inline disabled={videoDevices.length === 0} /> }
			</ChooserDiv>
			{ withBackground && isPhone && (
				<ChooserDiv sx={{ marginTop: -1 }}>
					<VideoBackgroundChooser disabled={videoDevices.length === 0} />
				</ChooserDiv>
			)}
		</>
	);
};

export default VideoInputChooser;
