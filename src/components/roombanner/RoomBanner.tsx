import { useEffect, useState } from 'react';
import { Alert } from '@mui/material';
import { styled } from '@mui/material/styles';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import { useAppSelector } from '../../store/hooks';
import { peersLengthSelector } from '../../store/selectors';
import RoomName from '../roomname/RoomName';
import { aloneInRoomLabel, closeLabel } from '../translated/translatedComponents';

const StyledAlert = styled(Alert)(({ theme }) => ({
	position: 'fixed',
	left: '50%',
	transform: 'translateX(-50%)',
	width: 'max-content',
	maxWidth: `min(calc(100% - ${theme.spacing(4)}), 40em)`,
	zIndex: theme.zIndex.appBar,
	'.MuiAlert-icon': {
		marginTop: 'auto',
		marginBottom: 'auto'
	},
	'.MuiAlert-message': {
		minWidth: 0
	}
}));

const RoomBanner = (): React.JSX.Element | null => {
	useAppSelector((state) => state.settings.locale);
	const roomId = useAppSelector((state) => state.room.roomId);
	const entered = useAppSelector((state) => state.room.entered);
	const others = useAppSelector(peersLengthSelector);
	const audioBlocked = useAppSelector((state) => state.ui.blockedAudioConsumers.length > 0);
	const [ shown, setShown ] = useState<boolean>();

	useEffect(() => {
		if (shown === undefined && entered) setShown(others === 0);
		else if (shown && others > 0) setShown(false);
	}, [ entered, others, shown ]);

	if (!shown || !roomId) return null;

	return (
		<StyledAlert
			severity='info'
			icon={<MeetingRoomIcon />}
			onClose={() => setShown(false)}
			closeText={closeLabel()}
			sx={{ top: (theme) => theme.spacing(audioBlocked ? 15 : 8) }}
		>
			<RoomName name={roomId} variant='title' />
			{ aloneInRoomLabel() }
		</StyledAlert>
	);
};

export default RoomBanner;
