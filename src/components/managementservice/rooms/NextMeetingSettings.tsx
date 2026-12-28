import { ReactNode, useEffect, useState } from 'react';
import { Box, Divider, Typography } from '@mui/material';
import { useAppDispatch } from '../../../store/hooks';
import { getData } from '../../../store/actions/managementActions';
import { Default } from '../../../utils/types';
import { attendanceRoomSettingLabel, attendanceRoomSettingTooltipLabel, fromNextMeetingLabel } from '../../translated/translatedComponents';
import ExplainedCheckbox from './ExplainedCheckbox';

interface NextMeetingSettingsProps {
	tenantId: number;
	attendanceEnabled: boolean;
	// eslint-disable-next-line no-unused-vars
	onAttendanceChange: (attendanceEnabled: boolean) => void;
	children?: ReactNode;
}

const NextMeetingSettings = ({ tenantId, attendanceEnabled, onAttendanceChange, children }: NextMeetingSettingsProps): React.JSX.Element | null => {
	const dispatch = useAppDispatch();
	const [ defaults, setDefaults ] = useState<Default[]>([]);

	useEffect(() => {
		dispatch(getData('defaults')).then((result) => setDefaults((result as { data?: Default[] } | undefined)?.data ?? []));
	}, []);

	const attendanceAllowed = defaults.some((d) => String(d.tenantId) === String(tenantId) && d.attendanceDays);

	if (!attendanceAllowed && !children) return null;

	return (
		<Box>
			<Divider sx={{ mt: 1.5, mb: 1.5 }} />
			<Typography variant='subtitle2' component='h3'>{ fromNextMeetingLabel() }</Typography>
			{ children }
			{ attendanceAllowed &&
				<ExplainedCheckbox
					label={attendanceRoomSettingLabel()}
					text={attendanceRoomSettingTooltipLabel()}
					checked={attendanceEnabled}
					onChange={(event) => onAttendanceChange(event.target.checked)}
				/>
			}
		</Box>
	);
};

export default NextMeetingSettings;
