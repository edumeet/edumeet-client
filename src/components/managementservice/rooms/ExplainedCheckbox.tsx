import { ChangeEvent } from 'react';
import { Box, Checkbox, FormControlLabel, IconButton } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import IndicatorTooltip from '../../indicatortooltip/IndicatorTooltip';

interface ExplainedCheckboxProps {
	label: string;
	text: string;
	checked: boolean;
	disabled?: boolean;
	// eslint-disable-next-line no-unused-vars
	onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
}

const ExplainedCheckbox = ({ label, text, checked, disabled, onChange }: ExplainedCheckboxProps): React.JSX.Element => (
	<Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', verticalAlign: 'middle', mr: 2 }}>
		<FormControlLabel control={<Checkbox checked={checked} disabled={disabled} onChange={onChange} />} label={label} sx={{ mr: 0 }} />
		<IndicatorTooltip title={text}>
			<IconButton size='small'>
				<InfoOutlinedIcon fontSize='small' />
			</IconButton>
		</IndicatorTooltip>
	</Box>
);

export default ExplainedCheckbox;
