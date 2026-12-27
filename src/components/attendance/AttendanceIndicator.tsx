import { Box } from '@mui/material';
import ChecklistIcon from '@mui/icons-material/Checklist';
import { useAppSelector } from '../../store/hooks';
import IndicatorTooltip from '../indicatortooltip/IndicatorTooltip';
import { attendanceKeptLabel } from '../translated/translatedComponents';

const AttendanceIndicator = (): React.JSX.Element | null => {
	useAppSelector((state) => state.settings.locale);
	const days = useAppSelector((state) => state.room.attendanceDays);

	if (!days) return null;

	return (
		<IndicatorTooltip title={attendanceKeptLabel(days)}>
			<Box component='span' sx={{ display: 'inline-flex', p: '5px' }}>
				<ChecklistIcon />
			</Box>
		</IndicatorTooltip>
	);
};

export default AttendanceIndicator;
