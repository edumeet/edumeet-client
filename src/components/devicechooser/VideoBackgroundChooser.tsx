import { InputLabel, ToggleButton, ToggleButtonGroup, Typography, styled } from '@mui/material';
import BlockIcon from '@mui/icons-material/Block';
import BlurOnIcon from '@mui/icons-material/BlurOn';
import EditIcon from '@mui/icons-material/Edit';
import ImageIcon from '@mui/icons-material/Image';
import { useId } from 'react';
import { setVideoBackgroundMode } from '../../store/actions/mediaActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { BackgroundType } from '../../utils/types';
import {
	selectVideoBackgroundLabel,
	videoBackgroundBlurLabel,
	videoBackgroundImageLabel,
	videoBackgroundLabel,
	videoBackgroundOffLabel
} from '../translated/translatedComponents';

const Row = styled('div')(({ theme }) => ({
	display: 'flex',
	flexDirection: 'row',
	alignItems: 'center',
	gap: theme.spacing(0.5, 1.5),
	width: '100%',
	[theme.breakpoints.down('sm')]: {
		flexDirection: 'column',
		alignItems: 'stretch'
	}
}));

// As wide as their text needs. On a phone the words go without their icons to fit, and a word that still does not fit
// the narrowest ones is cut off, not pushed out of the dialog.
const ModeButton = styled(ToggleButton)(({ theme }) => ({
	flex: '1 1 auto',
	minWidth: 0,
	gap: theme.spacing(0.75),
	padding: theme.spacing(0.5, 1),
	textTransform: 'none',
	whiteSpace: 'nowrap',
	[theme.breakpoints.down('sm')]: {
		gap: theme.spacing(0.5),
		padding: theme.spacing(0.5),
		letterSpacing: 'normal',
		'& .mode-icon': {
			display: 'none'
		}
	}
}));

const ModeText = styled('span')({
	overflow: 'hidden',
	textOverflow: 'ellipsis'
});

const InlineBox = styled('div')({
	position: 'relative',
	flex: '0 0 auto',
	height: 56,
	display: 'flex',
	alignItems: 'flex-end'
});

const InlineButton = styled(ToggleButton)({
	position: 'relative'
});

interface VideoBackgroundChooserProps {
	disabled?: boolean;
	inline?: boolean;
}

/**
 * One choice between no background effect, blur and a background image.
 * Image brings back the image chosen last; pressing it while it is on opens the dialog to choose another,
 * which the pencil on the button hints at.
 */
const VideoBackgroundChooser = ({ disabled, inline }: VideoBackgroundChooserProps): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const videoInProgress = useAppSelector((state) => state.me.videoInProgress);
	const mode = useAppSelector((state) => state.me.videoBackgroundEffect?.type) ?? BackgroundType.NONE;
	const labelId = `video-background-label-${useId()}`;
	const isDisabled = disabled || videoInProgress;
	const imageOn = mode === BackgroundType.IMAGE;

	// Not the group's onChange: that reports nothing new when the button that is on is pressed again.
	const handleClick = (_event: React.MouseEvent<HTMLElement>, value: BackgroundType): void => {
		dispatch(setVideoBackgroundMode(value));
	};

	if (inline) return (
		<InlineBox>
			<InputLabel id={labelId} shrink variant='outlined' sx={{ position: 'absolute', top: 0, left: 0, transformOrigin: 'top left', transform: 'translate(0, -9px) scale(0.75)' }}>
				{ videoBackgroundLabel() }
			</InputLabel>
			<ToggleButtonGroup
				exclusive
				size='small'
				color='primary'
				value={mode}
				disabled={isDisabled}
				aria-labelledby={labelId}
			>
				<InlineButton value={BackgroundType.NONE} onClick={handleClick} aria-label={videoBackgroundOffLabel()} title={videoBackgroundOffLabel()}>
					<BlockIcon fontSize='small' />
				</InlineButton>
				<InlineButton value={BackgroundType.BLUR} onClick={handleClick} aria-label={videoBackgroundBlurLabel()} title={videoBackgroundBlurLabel()}>
					<BlurOnIcon fontSize='small' />
				</InlineButton>
				<InlineButton
					value={BackgroundType.IMAGE}
					onClick={handleClick}
					aria-label={videoBackgroundImageLabel()}
					title={imageOn ? selectVideoBackgroundLabel() : videoBackgroundImageLabel()}
				>
					<ImageIcon fontSize='small' />
					{ imageOn && <EditIcon sx={{ position: 'absolute', right: 1, bottom: 1, fontSize: '0.7rem' }} /> }
				</InlineButton>
			</ToggleButtonGroup>
		</InlineBox>
	);

	return (
		<Row>
			<Typography id={labelId} variant='body2' color='text.secondary'>
				{ videoBackgroundLabel() }
			</Typography>
			<ToggleButtonGroup
				exclusive
				size='small'
				color='primary'
				value={mode}
				disabled={isDisabled}
				aria-labelledby={labelId}
				sx={{ flex: '1 1 auto', minWidth: 0 }}
			>
				<ModeButton value={BackgroundType.NONE} onClick={handleClick}>
					<BlockIcon className='mode-icon' fontSize='small' />
					<ModeText>{ videoBackgroundOffLabel() }</ModeText>
				</ModeButton>
				<ModeButton value={BackgroundType.BLUR} onClick={handleClick}>
					<BlurOnIcon className='mode-icon' fontSize='small' />
					<ModeText>{ videoBackgroundBlurLabel() }</ModeText>
				</ModeButton>
				<ModeButton
					value={BackgroundType.IMAGE}
					onClick={handleClick}
					title={imageOn ? selectVideoBackgroundLabel() : undefined}
				>
					<ImageIcon className='mode-icon' fontSize='small' />
					<ModeText>{ videoBackgroundImageLabel() }</ModeText>
					{ imageOn && <EditIcon sx={{ fontSize: '0.9rem' }} /> }
				</ModeButton>
			</ToggleButtonGroup>
		</Row>
	);
};

export default VideoBackgroundChooser;
