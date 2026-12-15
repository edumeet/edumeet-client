import { ReactNode } from 'react';
import { Box, Popover } from '@mui/material';
import { styled } from '@mui/material/styles';

const Panel = styled(Box)(({ theme }) => ({
	padding: theme.spacing(2),
	minWidth: 280,
}));

interface TopBarPopoverProps {
	anchorEl: HTMLElement | null;
	onClose: () => void;
	children: ReactNode;
}

const TopBarPopover = ({ anchorEl, onClose, children }: TopBarPopoverProps): React.JSX.Element => (
	<Popover
		open={Boolean(anchorEl)}
		anchorEl={anchorEl}
		onClose={onClose}
		anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
		transformOrigin={{ vertical: 'top', horizontal: 'center' }}
	>
		<Panel>
			{children}
		</Panel>
	</Popover>
);

export default TopBarPopover;
