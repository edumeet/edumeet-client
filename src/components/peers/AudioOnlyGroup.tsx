import { memo, useEffect, useMemo, useRef } from 'react';
import { Box, styled } from '@mui/material';
import MicOffIcon from '@mui/icons-material/MicOff';
import GroupsIcon from '@mui/icons-material/Groups';
import { useAppSelector, usePeerConsumers } from '../../store/hooks';
import { activeSpeakerIdSelector, audioOnlySessionPeersSelector } from '../../store/selectors';
import { Peer } from '../../store/slices/peersSlice';
import { useConsumerVolume } from '../volume/useConsumerVolume';
import { otherParticipantsLabel } from '../translated/translatedComponents';
import { intl } from '../../utils/intlManager';

// The detection loop in startActions counts a speaker from a scaled volume above 0.5.
const SPEAKING_VOLUME = 1;
// The tile is one button, so screen readers read its label and not the names inside it.
const NAMES_IN_LABEL = 5;

const Panel = styled(Box)(({ theme }) => ({
	position: 'absolute',
	inset: 0,
	display: 'flex',
	flexDirection: 'column',
	padding: theme.spacing(1),
	gap: theme.spacing(0.5),
	color: 'white',
	backgroundColor: 'rgba(0, 0, 0, 0.45)',
	borderRadius: 'inherit',
	cursor: 'pointer',
	overflow: 'hidden',
	'&:focus-visible': {
		outline: '2px solid white',
		outlineOffset: -2,
	},
}));

const Header = styled('div')(({ theme }) => ({
	display: 'flex',
	alignItems: 'center',
	gap: theme.spacing(0.5),
	flexShrink: 0,
	fontSize: '0.75rem',
	opacity: 0.85,
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
}));

// Names flow side by side and wrap only at the edge of the tile.
const List = styled('ul')(({ theme }) => ({
	position: 'relative',
	listStyle: 'none',
	margin: 0,
	padding: 0,
	display: 'flex',
	flexWrap: 'wrap',
	alignContent: 'flex-start',
	gap: theme.spacing(0.5),
	overflowY: 'auto',
	scrollbarWidth: 'thin',
	minHeight: 0,
}));

// The speaker gets a ring, not bold text: a wider name would make the
// following names jump to another line.
const Row = styled('li')<{ speaking: number }>(({ theme, speaking }) => ({
	display: 'inline-flex',
	alignItems: 'center',
	gap: theme.spacing(0.5),
	maxWidth: '100%',
	padding: theme.spacing(0, 0.75, 0, 0.5),
	borderRadius: 12,
	fontSize: '0.8125rem',
	lineHeight: 1.7,
	backgroundColor: 'rgba(255, 255, 255, 0.08)',
	transition: 'background-color 0.2s, box-shadow 0.2s',
	...(speaking && {
		backgroundColor: 'rgba(255, 255, 255, 0.22)',
		boxShadow: 'inset 0 0 0 1px rgb(100, 230, 0)',
	}),
}));

const Name = styled('span')({
	maxWidth: '12em',
	minWidth: 0,
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
});

const Level = styled('span')({
	display: 'flex',
	alignItems: 'center',
	gap: 2,
	width: 14,
	height: 14,
	flexShrink: 0,
});

const LevelBar = styled('span')<{ level: number, active: number }>(({ level, active }) => ({
	width: 3,
	borderRadius: 2,
	height: `${level}%`,
	backgroundColor: active ? 'rgb(100, 230, 0)' : 'rgba(255, 255, 255, 0.5)',
	transition: 'height 0.1s',
}));

// Middle bar tallest, so speech reads as a small equalizer.
const BAR_FACTORS = [ 0.7, 1, 0.8 ];

const VolumeLevel = ({ volume }: { volume: number }): React.JSX.Element => (
	<Level aria-hidden>
		{ BAR_FACTORS.map((factor, index) => (
			<LevelBar
				key={index}
				level={Math.min(100, 25 + (volume * 10 * factor))}
				active={volume >= SPEAKING_VOLUME ? 1 : 0}
			/>
		)) }
	</Level>
);

interface AudioOnlyRowProps {
	peer: Peer;
	speaking: boolean;
}

// Memoized: a change of speaker, up to twice a second, re-renders only the two rows it concerns.
const AudioOnlyRow = memo(({ peer, speaking }: AudioOnlyRowProps): React.JSX.Element => {
	const { micConsumer } = usePeerConsumers(peer.id);
	const volume = useConsumerVolume(micConsumer);
	const muted = !micConsumer || micConsumer.remotePaused;

	return (
		<Row speaking={speaking ? 1 : 0} data-peer-id={peer.id}>
			{ muted ?
				<MicOffIcon color='error' sx={{ fontSize: 14 }} /> :
				<VolumeLevel volume={volume} />
			}
			<Name title={peer.displayName}>{ peer.displayName || peer.id }</Name>
		</Row>
	);
});

AudioOnlyRow.displayName = 'AudioOnlyRow';

interface AudioOnlyGroupProps {
	onClick: () => void;
}

/**
 * The content of the tile that groups the participants without video: every
 * one of them by name, side by side, with a level meter or a muted icon, the
 * one speaking highlighted. Alphabetical, so a name does not move when
 * someone speaks; the list scrolls to keep the speaker in view.
 */
const AudioOnlyGroup = ({ onClick }: AudioOnlyGroupProps): React.JSX.Element => {
	const peers = useAppSelector(audioOnlySessionPeersSelector);
	const activeSpeakerId = useAppSelector(activeSpeakerIdSelector);
	const listRef = useRef<HTMLUListElement>(null);

	const locale = useAppSelector((state) => state.settings.locale);

	// In the order of the interface language: Æ, Ø and Å come last in Norwegian.
	const sortedPeers = useMemo(() => [ ...peers ].sort(
		(a, b) => (a.displayName ?? a.id).localeCompare(b.displayName ?? b.id, intl.locale)
	), [ peers, locale ]);

	useEffect(() => {
		const list = listRef.current;

		if (!list || !activeSpeakerId) return;

		const row = Array.from(list.children).find(
			(child) => (child as HTMLElement).dataset.peerId === activeSpeakerId
		) as HTMLElement | undefined;

		if (!row) return;

		// Scroll only the list, not the page around it as scrollIntoView would.
		if (row.offsetTop < list.scrollTop)
			list.scrollTop = row.offsetTop;
		else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
			list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
	}, [ activeSpeakerId, sortedPeers ]);

	const label = otherParticipantsLabel(peers.length);
	const names = sortedPeers.slice(0, NAMES_IN_LABEL)
		.map((peer) => peer.displayName || peer.id)
		.join(', ');
	const ariaLabel = `${label}: ${names}${sortedPeers.length > NAMES_IN_LABEL ? ', …' : ''}`;

	return (
		<Panel
			role='button'
			tabIndex={0}
			aria-label={ariaLabel}
			onClick={onClick}
			onKeyDown={(event) => {
				if (event.key !== 'Enter' && event.key !== ' ') return;

				event.preventDefault();
				onClick();
			}}
		>
			<Header>
				<GroupsIcon sx={{ fontSize: 16 }} />
				{ label }
			</Header>
			<List ref={listRef}>
				{ sortedPeers.map((peer) => (
					<AudioOnlyRow key={peer.id} peer={peer} speaking={peer.id === activeSpeakerId} />
				)) }
			</List>
		</Panel>
	);
};

export default AudioOnlyGroup;
