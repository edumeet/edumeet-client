import { MenuItem } from '@mui/material';
import PictureInPictureAltIcon from '@mui/icons-material/PictureInPictureAlt';
import { MenuItemProps } from '../floatingmenu/FloatingMenu';
import MoreActions from '../moreactions/MoreActions';
import { minimizeLabel } from '../translated/translatedComponents';
import { sendToApp } from '../../utils/nativeApp';

const Minimize = ({
	onClick
}: MenuItemProps): React.JSX.Element => {
	const label = minimizeLabel();

	return (
		<MenuItem
			aria-label={label}
			onClick={() => {
				onClick();

				sendToApp({ type: 'minimize' });
			}}
		>
			<PictureInPictureAltIcon />
			<MoreActions>
				{ label }
			</MoreActions>
		</MenuItem>
	);
};

export default Minimize;
