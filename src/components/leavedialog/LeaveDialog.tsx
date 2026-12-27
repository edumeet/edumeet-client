import { Box, Button } from '@mui/material';
import { type BlockerFunction, useBlocker } from 'react-router-dom';
import GenericDialog from '../genericdialog/GenericDialog';
import {
	confirmLeaveLabel,
	leaveLabel,
	noLabel,
	yesLabel
} from '../translated/translatedComponents';
import { useAppDispatch, usePermissionSelector } from '../../store/hooks';
import { leaveRoom } from '../../store/actions/roomActions';
import { permissions } from '../../utils/roles';
import { useMeetingHistoryEntry } from '../../utils/meetingHistory';
import CloseMeetingButton from '../textbuttons/CloseMeetingButton';

const isBrowserBack: BlockerFunction = ({ historyAction }) => historyAction === 'POP';

interface LeaveDialogProps {
	open?: boolean;
	onClose?: () => void;
}

const LeaveDialog = ({ open = false, onClose }: LeaveDialogProps): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const isModerator = usePermissionSelector(permissions.MODERATE_ROOM);
	const browserBack = useBlocker(isBrowserBack);

	useMeetingHistoryEntry();

	const handleClose = (): void => {
		onClose?.();
		browserBack.reset?.();
	};

	const handleConfirmLeave = (): void => {
		handleClose();
		dispatch(leaveRoom());
	};

	return (
		<GenericDialog
			open={open || browserBack.state === 'blocked'}
			onClose={handleClose}
			{...(isModerator && { maxWidth: 'sm' })}
			title={leaveLabel()}
			content={confirmLeaveLabel()}
			actions={
				<Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
					{/* Stays on the far left */}
					{isModerator ? <CloseMeetingButton /> : <div />}

					{/* Grouped together on the far right */}
					<Box sx={{ display: 'flex', gap: 1 }}>
						<Button onClick={handleClose} variant='outlined' data-edumeet-control='leave-cancel'>
							{noLabel()}
						</Button>
						<Button color='error' variant='contained' onClick={handleConfirmLeave} data-edumeet-control='leave-confirm'>
							{yesLabel()}
						</Button>
					</Box>
				</Box>
			}
		/>
	);
};

export default LeaveDialog;
