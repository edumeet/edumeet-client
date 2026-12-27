import CloseIcon from '@mui/icons-material/Close';
import { Box, Button, IconButton, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material';
import { closeLabel, imagesStayOnDeviceLabel } from '../translated/translatedComponents';
import RemoveAllImagesButton from './RemoveAllImagesButton';
import UploadImageButton from './UploadFileButton';

interface BackgroundDialogActionsProps {
	onClose: () => void;
}

const BackgroundDialogActions = ({ onClose }: BackgroundDialogActionsProps): React.JSX.Element => {
	const theme = useTheme();
	const phone = useMediaQuery(theme.breakpoints.down('sm'));

	return (
		<Box sx={{ width: '100%' }}>
			<Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
				{ imagesStayOnDeviceLabel() }
			</Typography>
			<Box sx={{
				display: 'flex',
				flexWrap: phone ? 'nowrap' : 'wrap',
				alignItems: 'center',
				justifyContent: 'flex-end',
				gap: 1,
				width: '100%',
				'& .MuiButton-root': phone ? { lineHeight: 1.3, textAlign: 'center' } : { whiteSpace: 'nowrap' },
			}}>
				<UploadImageButton />
				<RemoveAllImagesButton />
				{ phone ? (
					<Tooltip title={ closeLabel() }>
						<IconButton aria-label={ closeLabel() } onClick={ onClose }>
							<CloseIcon />
						</IconButton>
					</Tooltip>
				) : (
					<Button
						onClick={ onClose }
						size='small'
						startIcon={ <CloseIcon /> }
						variant='contained'
					>
						{ closeLabel() }
					</Button>
				) }
			</Box>
		</Box>
	);
};

export default BackgroundDialogActions;
