import DeleteForever from '@mui/icons-material/DeleteForever';
import { Typography, useMediaQuery, useTheme } from '@mui/material';
import { clearImageStorage } from '../../store/actions/meActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { BackgroundType } from '../../utils/types';
import ConfirmButton from '../textbuttons/ConfirmButton';
import {
	cameraBackgroundToBlurLabel,
	removeAllImagesConfirmLabel,
	removeAllImagesInUseLabel,
	removeAllImagesLabel
} from '../translated/translatedComponents';

const RemoveAllImagesButton = (): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const theme = useTheme();
	const phone = useMediaQuery(theme.breakpoints.down('sm'));
	const cameraImage = useAppSelector((state) => state.me.videoBackgroundEffect?.type === BackgroundType.IMAGE);
	const roomImage = useAppSelector((state) => Boolean(state.me.selectedDestop));

	return (
		<ConfirmButton
			label={ removeAllImagesLabel() }
			confirmContent={
				<Typography>
					{ removeAllImagesConfirmLabel() }
					{ (cameraImage || roomImage) && ` ${removeAllImagesInUseLabel()}` }
					{ cameraImage && ` ${cameraBackgroundToBlurLabel()}` }
				</Typography>
			}
			onConfirm={ () => dispatch(clearImageStorage()) }
			variant='text'
			size='small'
			startIcon={ <DeleteForever /> }
			icon={ phone ? <DeleteForever /> : undefined }
			sx={ phone ? { order: -1, marginRight: 'auto' } : undefined }
		/>
	);
};

export default RemoveAllImagesButton;
