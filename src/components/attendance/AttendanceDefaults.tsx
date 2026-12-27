import { Checkbox, TextField, Tooltip } from '@mui/material';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import LockIcon from '@mui/icons-material/Lock';
import { attendanceDaysLabel, attendanceListsLabel, attendanceTenantSettingTooltipLabel } from '../translated/translatedComponents';

const PROPOSED_DAYS = '180';

interface AttendanceDefaultsProps {
	days: string | null;
	// eslint-disable-next-line no-unused-vars
	setDays: (days: string | null) => void;
	lock: boolean;
	// eslint-disable-next-line no-unused-vars
	setLock: (lock: boolean) => void;
	disabled: boolean;
	lockDisabled: boolean;
}

const AttendanceDefaults = ({ days, setDays, lock, setLock, disabled, lockDisabled }: AttendanceDefaultsProps): React.JSX.Element => (
	<>
		<tr>
			<td><Tooltip title={attendanceTenantSettingTooltipLabel()} placement='right'><span>{attendanceListsLabel()}</span></Tooltip></td>
			<td><Checkbox disabled={disabled} checked={days !== null} onChange={(event) => setDays(event.target.checked ? PROPOSED_DAYS : null)} /></td>
			<td><Checkbox disabled={lockDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={lock} onChange={(event) => setLock(event.target.checked)} /></td>
		</tr>
		{ days !== null && (
			<tr>
				<td>{attendanceDaysLabel()}</td>
				<td>
					<TextField
						id='attendanceDays'
						type='number'
						size='small'
						sx={{ width: '7em' }}
						disabled={disabled}
						onChange={(event) => setDays(event.target.value)}
						value={days}
						slotProps={{ htmlInput: { min: 1, max: 365, step: 1, 'aria-label': attendanceDaysLabel() } }}
					/>
				</td>
				<td />
			</tr>
		)}
	</>
);

export default AttendanceDefaults;
