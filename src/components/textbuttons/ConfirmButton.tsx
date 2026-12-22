import { Button, ButtonProps, IconButton, SxProps, Theme, Tooltip } from '@mui/material';
import { ReactNode, useState } from 'react';
import GenericDialog from '../genericdialog/GenericDialog';
import {
	noLabel,
	yesLabel
} from '../translated/translatedComponents';

interface ConfirmButtonProps extends Pick<ButtonProps, 'size' | 'color' | 'variant'> {
	label: string;
	confirmContent: ReactNode;
	confirmTitle?: string;
	disabled?: boolean;
	onConfirm: () => void;
	icon?: ReactNode;
	startIcon?: ReactNode;
	sx?: SxProps<Theme>;
}

const ConfirmButton = ({
	label,
	confirmContent,
	confirmTitle,
	disabled,
	onConfirm,
	icon,
	startIcon,
	sx,
	size,
	color = 'error',
	variant = 'contained',
}: ConfirmButtonProps): React.JSX.Element => {
	const [ confirmOpen, setConfirmOpen ] = useState(false);

	const handleCloseConfirm = (): void => setConfirmOpen(false);

	const handleConfirm = (): void => {
		setConfirmOpen(false);
		onConfirm();
	};

	return (
		<>
			{ icon ? (
				<Tooltip title={label}>
					<IconButton
						aria-label={label}
						color={color}
						onClick={() => setConfirmOpen(true)}
						disabled={disabled}
						size={size}
						sx={sx}
					>
						{ icon }
					</IconButton>
				</Tooltip>
			) : (
				<Button
					aria-label={label}
					color={color}
					variant={variant}
					onClick={() => setConfirmOpen(true)}
					disabled={disabled}
					size={size}
					startIcon={startIcon}
					sx={sx}
				>
					{ label }
				</Button>
			) }

			<GenericDialog
				open={confirmOpen}
				onClose={handleCloseConfirm}
				title={confirmTitle ?? label}
				content={confirmContent}
				actions={
					<>
						<Button onClick={handleCloseConfirm} disabled={disabled} variant='outlined'>
							{ noLabel() }
						</Button>
						<Button
							color={color}
							variant='contained'
							onClick={handleConfirm}
							disabled={disabled}
						>
							{ yesLabel() }
						</Button>
					</>
				}
			/>
		</>
	);
};

export default ConfirmButton;
