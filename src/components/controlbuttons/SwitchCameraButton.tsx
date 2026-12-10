import FlipCameraAndroidIcon from '@mui/icons-material/FlipCameraAndroid';
import { switchCamera } from '../../store/actions/mediaActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { switchCameraLabel } from '../translated/translatedComponents';
import ControlButton, { ControlButtonProps } from './ControlButton';

const SwitchCameraButton = ({ ...props }: ControlButtonProps): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const videoInProgress = useAppSelector((state) => state.me.videoInProgress);
	const webcamEnabled = useAppSelector((state) => state.me.webcamEnabled);

	useAppSelector((state) => state.settings.locale);

	return (
		<ControlButton
			toolTip={switchCameraLabel()}
			onClick={() => dispatch(switchCamera())}
			disabled={videoInProgress || !webcamEnabled}
			{ ...props }
		>
			<FlipCameraAndroidIcon />
		</ControlButton>
	);
};

export default SwitchCameraButton;
