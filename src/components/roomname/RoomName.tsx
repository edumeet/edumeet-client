import { useState } from 'react';
import { Box, Tooltip } from '@mui/material';

interface RoomNameProps {
	name: string;
	variant: 'button' | 'title';
}

const RoomName = ({ name, variant }: RoomNameProps): React.JSX.Element => {
	const [ tooltip, setTooltip ] = useState('');
	const showWhenCut = (element: HTMLElement): void => setTooltip(element.scrollWidth > element.clientWidth ? name : '');
	const look = variant === 'title'
		? { display: 'block', fontWeight: 'bold' }
		: { display: 'inline-block', maxWidth: '12em', verticalAlign: 'bottom', textTransform: 'none' };

	return (
		<Tooltip title={tooltip}>
			<Box
				component='span'
				dir='auto'
				onMouseEnter={(event: React.MouseEvent<HTMLElement>) => showWhenCut(event.currentTarget)}
				onTouchStart={(event: React.TouchEvent<HTMLElement>) => showWhenCut(event.currentTarget)}
				sx={{ ...look, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
			>
				{name}
			</Box>
		</Tooltip>
	);
};

export default RoomName;
