import { useEffect, useMemo, useRef } from 'react';
import { Box, styled } from '@mui/material';
import MicOffIcon from '@mui/icons-material/MicOff';
import GroupsIcon from '@mui/icons-material/Groups';
import { useAppSelector, usePeerConsumers } from '../../store/hooks';
import { activeSpeakerIdSelector, audioOnlySessionPeersSelector } from '../../store/selectors';
import { Peer } from '../../store/slices/peersSlice';
import { useConsumerVolume } from '../volume/useConsumerVolume';
import { participantsWithoutVideoLabel } from '../translated/translatedComponents';

// The detection loop in startActions counts a speaker from a scaled volume above 0.5.
const SPEAKING_VOLUME = 1;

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

const List = styled('ul')({
	position: 'relative',
	listStyle: 'none',
	margin: 0,
	padding: 0,
	overflowY: 'auto',
	scrollbarWidth: 'thin',
	minHeight: 0,
});

const Row = styled('li')<{ speaking: number }>(({ theme, speaking }) => ({
	display: 'flex',
	alignItems: 'center',
	gap: theme.spacing(0.75),
	padding: theme.spacing(0.25, 0.75),
	borderRadius: theme.spacing(0.5),
	fontSize: '0.875rem',
	lineHeight: 1.6,
	transition: 'background-color 0.2s',
	...(speaking && {
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		fontWeight: 600,
	}),
}));

const Name = styled('span')({
	flex: 1,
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

const AudioOnlyRow = ({ peer, speaking }: AudioOnlyRowProps): React.JSX.Element => {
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
};

interface AudioOnlyGroupProps {
	onClick: () => void;
}

/**
 * The content of the tile that groups the participants without video: every
 * one of them by name, with a level meter or a muted icon, the one speaking
 * highlighted. Alphabetical, so a row does not move when someone speaks; the
 * list scrolls to keep the speaker in view.
 */
const AudioOnlyGroup = ({ onClick }: AudioOnlyGroupProps): React.JSX.Element => {
	const peers = useAppSelector(audioOnlySessionPeersSelector);
	const activeSpeakerId = useAppSelector(activeSpeakerIdSelector);
	const listRef = useRef<HTMLUListElement>(null);

	const sortedPeers = useMemo(() => [ ...peers ].sort(
		(a, b) => (a.displayName ?? a.id).localeCompare(b.displayName ?? b.id)
	), [ peers ]);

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

	const label = participantsWithoutVideoLabel(peers.length);

	return (
		<Panel
			role='button'
			tabIndex={0}
			aria-label={label}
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
