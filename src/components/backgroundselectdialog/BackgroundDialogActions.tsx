import CloseIcon from '@mui/icons-material/Close';
import { Box, Button, IconButton, Tooltip, useMediaQuery, useTheme } from '@mui/material';
import { closeLabel } from '../translated/translatedComponents';
import RemoveAllImagesButton from './RemoveAllImagesButton';
import UploadImageButton from './UploadFileButton';

interface BackgroundDialogActionsProps {
	onClose: () => void;
}

const BackgroundDialogActions = ({ onClose }: BackgroundDialogActionsProps): React.JSX.Element => {
	const theme = useTheme();
	const phone = useMediaQuery(theme.breakpoints.down('sm'));

	return (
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
	);
};

export default BackgroundDialogActions;
