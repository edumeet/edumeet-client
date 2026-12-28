import { useEffect, useState } from 'react';
import { Box, Checkbox, Divider, FormControlLabel, Typography } from '@mui/material';
import { useAppDispatch } from '../../../store/hooks';
import { getData } from '../../../store/actions/managementActions';
import { Default } from '../../../utils/types';
import { roomEncrypted, tenantDefault } from '../../../utils/roomEncryption';
import { attendanceRoomSettingLabel, attendanceRoomSettingTooltipLabel, endToEndEncryptionLabel, endToEndEncryptionTooltipLabel, fromNextMeetingLabel } from '../../translated/translatedComponents';
import ExplainedCheckbox from './ExplainedCheckbox';

interface NextMeetingSettingsProps {
	tenantId: number;
	endToEndEncryption: boolean | null;
	// eslint-disable-next-line no-unused-vars
	onEndToEndEncryptionChange: (endToEndEncryption: boolean) => void;
	attendanceEnabled: boolean;
	// eslint-disable-next-line no-unused-vars
	onAttendanceChange: (attendanceEnabled: boolean) => void;
}

const NextMeetingSettings = ({
	tenantId,
	endToEndEncryption,
	onEndToEndEncryptionChange,
	attendanceEnabled,
	onAttendanceChange
}: NextMeetingSettingsProps): React.JSX.Element | null => {
	const dispatch = useAppDispatch();
	const [ defaults, setDefaults ] = useState<Default[]>();

	useEffect(() => {
		dispatch(getData('defaults')).then((result) => setDefaults((result as { data?: Default[] } | undefined)?.data ?? []));
	}, []);

	if (!defaults) return null;

	const tenant = tenantDefault(defaults, tenantId);
	const encrypted = roomEncrypted(endToEndEncryption, tenant);

	return (
		<Box>
			<Divider sx={{ mt: 1.5, mb: 1.5 }} />
			<Typography variant='subtitle2' component='h3'>{ fromNextMeetingLabel() }</Typography>
			{ tenant?.endToEndEncryptionLock ?
				<ExplainedCheckbox label={endToEndEncryptionLabel()} text={endToEndEncryptionTooltipLabel()} checked={encrypted} disabled />
				:
				<FormControlLabel
					control={<Checkbox checked={encrypted} onChange={(event) => onEndToEndEncryptionChange(event.target.checked)} />}
					label={endToEndEncryptionLabel()}
				/>
			}
			{ tenant?.attendanceDays ?
				<ExplainedCheckbox
					label={attendanceRoomSettingLabel()}
					text={attendanceRoomSettingTooltipLabel()}
					checked={attendanceEnabled}
					onChange={(event) => onAttendanceChange(event.target.checked)}
				/>
				: null
			}
		</Box>
	);
};

export default NextMeetingSettings;
