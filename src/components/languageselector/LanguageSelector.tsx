import {
	FormControl,
	FormHelperText,
	IconButton,
	Menu,
	MenuItem,
	Select,
	SelectChangeEvent,
	Tooltip,
} from '@mui/material';
import { Language } from '@mui/icons-material';
import { useState } from 'react';
import { setLocale } from '../../store/actions/localeActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { findLocale, localeList } from '../../utils/intlManager';
import LanguageName from './LanguageName';
import {
	selectLanguageLabel
} from '../translated/translatedComponents';

interface LanguageSelectorProps {
	// A globe icon button that opens the list of languages, for the title bar of the join page, the lobby and the start page.
	compact?: boolean;
}

const LanguageSelector = ({ compact = false }: LanguageSelectorProps): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const locale = useAppSelector((state) => state.settings.locale);
	const localeInProgress = useAppSelector((state) => state.room.localeInProgress);
	const [ menuAnchor, setMenuAnchor ] = useState<HTMLElement | null>(null);
	// Until the language is loaded, the stored value can be a browser tag like cs-cz.
	const value = (locale && findLocale(locale)?.locale[0]) || 'en';

	const handleLocaleChange = (event: SelectChangeEvent<string>): void => {
		dispatch(setLocale(event.target.value));
	};

	if (compact) {
		return (
			<>
				<Tooltip title={selectLanguageLabel()} placement='bottom'>
					<span>
						<IconButton
							size='small'
							aria-label={selectLanguageLabel()}
							aria-haspopup='menu'
							aria-expanded={menuAnchor !== null}
							disabled={localeInProgress}
							onClick={(event) => setMenuAnchor(event.currentTarget)}
						>
							<Language />
						</IconButton>
					</span>
				</Tooltip>
				<Menu anchorEl={menuAnchor} open={menuAnchor !== null} onClose={() => setMenuAnchor(null)}>
					{ localeList.map((language) => (
						<MenuItem
							key={language.locale[0]}
							selected={language.locale[0] === value}
							onClick={() => {
								setMenuAnchor(null);
								dispatch(setLocale(language.locale[0]));
							}}
						>
							<LanguageName language={language} />
						</MenuItem>
					))}
				</Menu>
			</>
		);
	}

	return (
		<FormControl fullWidth>
			<Select
				value={value}
				onChange={handleLocaleChange}
				displayEmpty
				autoWidth
				disabled={localeInProgress}
			>
				{ localeList.map((language) => (
					<MenuItem key={language.locale[0]} value={language.locale[0]} >
						<LanguageName language={language} />
					</MenuItem>
				))}
			</Select>
			<FormHelperText>
				{ selectLanguageLabel() }
			</FormHelperText>
		</FormControl>
	);
};

export default LanguageSelector;
