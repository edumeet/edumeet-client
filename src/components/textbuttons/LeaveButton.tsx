import { Button } from '@mui/material';
import { useState } from 'react';
import { leaveLabel } from '../translated/translatedComponents';
import LeaveDialog from '../leavedialog/LeaveDialog';

const LeaveButton = (): React.JSX.Element => {
	const [ confirmOpen, setConfirmOpen ] = useState(false);

	return (
		<>
			<Button
				aria-label={leaveLabel()}
				data-edumeet-control='leave'
				color='error'
				variant='contained'
				onClick={() => setConfirmOpen(true)}
				size='small'
				tabIndex={-1}
			>
				{leaveLabel()}
			</Button>

			<LeaveDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} />
		</>
	);
};

export default LeaveButton;
