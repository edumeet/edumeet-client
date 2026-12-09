import {
	Button,
	ButtonProps,
	FormControl,
	FormHelperText,
	InputLabel,
	MenuItem,
	Select,
	styled
} from '@mui/material';
import { memo, ReactElement, useId } from 'react';
import { MediaDevice } from '../../services/deviceService';
import { applyLabel } from '../translated/translatedComponents';

interface DeviceChooserProps {
	value: string;
	// eslint-disable-next-line no-unused-vars
	setValue: (value: string) => void;
	name: string;
	devicesLabel: string;
	noDevicesLabel: string;
	disabled: boolean;
	devices: MediaDevice[];
	extraButtons?: ReactElement;
	helperText?: string;
}

export const ChooserDiv = styled('div')(({ theme }) => ({
	display: 'flex',
	flexDirection: 'row',
	alignItems: 'center',
	gap: theme.spacing(1),
	margin: theme.spacing(2, 0)
}));

export const ApplyButton = (props: ButtonProps): React.JSX.Element => (
	<Button
		sx={{ minWidth: 'fit-content', marginRight: 1 }}
		variant='contained'
		color='error'
		size='small'
		{...props}
	>
		{ applyLabel() }
	</Button>
);

const DeviceChooser = ({
	value,
	setValue,
	name,
	devicesLabel,
	noDevicesLabel,
	disabled,
	devices,
	extraButtons,
	helperText
}: DeviceChooserProps): React.JSX.Element => {
	const label = devices.length ? devicesLabel : noDevicesLabel;
	const labelId = `device-select-label-${useId()}`;

	return (
		<FormControl variant='outlined' fullWidth>
			<InputLabel id={labelId}>
				{ label }
			</InputLabel>
			<Select
				labelId={labelId}
				label={label}
				startAdornment={extraButtons}
				value={devices.length ? (value || '') : ''}
				onChange={(event) => {
					if (event.target.value)
						setValue(event.target.value);
				}}
				displayEmpty
				name={name}
				autoWidth
				disabled={disabled}
			>
				{ devices.map((device, index) => {
					return (
						<MenuItem
							key={index}
							value={device.deviceId}
						>
							{ device.label ? device.label : (index + 1) }
						</MenuItem>
					);
				})}
			</Select>
			{ helperText && <FormHelperText>{ helperText }</FormHelperText> }
		</FormControl>
	);
};

export default memo(DeviceChooser);
