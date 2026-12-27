import { useEffect, useState } from 'react';
import { Checkbox, FormControlLabel, Tooltip } from '@mui/material';
import { useAppDispatch } from '../../store/hooks';
import { getData } from '../../store/actions/managementActions';
import { Default } from '../../utils/types';
import { attendanceRoomSettingLabel, attendanceRoomSettingTooltipLabel } from '../translated/translatedComponents';

interface AttendanceSwitchProps {
	tenantId: number;
	checked: boolean;
	// eslint-disable-next-line no-unused-vars
	onChange: (checked: boolean) => void;
}

const AttendanceSwitch = ({ tenantId, checked, onChange }: AttendanceSwitchProps): React.JSX.Element | null => {
	const dispatch = useAppDispatch();
	const [ defaults, setDefaults ] = useState<Default[]>([]);

	useEffect(() => {
		dispatch(getData('defaults')).then((result) => setDefaults((result as { data?: Default[] } | undefined)?.data ?? []));
	}, []);

	if (!defaults.some((d) => String(d.tenantId) === String(tenantId) && d.attendanceDays)) return null;

	return (
		<Tooltip title={attendanceRoomSettingTooltipLabel()}>
			<FormControlLabel control={<Checkbox checked={checked} onChange={(event) => onChange(event.target.checked)} />} label={attendanceRoomSettingLabel()} />
		</Tooltip>
	);
};

export default AttendanceSwitch;
