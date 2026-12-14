import { useEffect, useRef, useState } from 'react';
import { Fade, styled } from '@mui/material';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import { useAppSelector } from '../../store/hooks';
import { hiddenActiveSpeakerSelector } from '../../store/selectors';
import { isSpeakingLabel } from '../translated/translatedComponents';

// The speaker detection clears the active speaker at every pause between
// words; keep the name up this long after that so it does not blink.
export const SPEAKING_BANNER_LINGER_MS = 1500;

const Banner = styled('div')(({ theme }) => ({
	position: 'fixed',
	// Just under the top bar (40px high, 4px from the top when floating).
	top: 52,
	left: '50%',
	transform: 'translateX(-50%)',
	maxWidth: '80vw',
	display: 'flex',
	alignItems: 'center',
	gap: theme.spacing(0.75),
	padding: theme.spacing(0.5, 1.5),
	borderRadius: 16,
	backgroundColor: 'rgba(0, 0, 0, 0.65)',
	color: 'white',
	fontSize: '0.875rem',
	whiteSpace: 'nowrap',
	pointerEvents: 'none',
	zIndex: theme.zIndex.appBar,
}));

const Text = styled('span')({
	overflow: 'hidden',
	textOverflow: 'ellipsis',
});

/**
 * "Name is speaking…" under the top bar, for a speaker no tile shows while
 * participants without video are hidden. Takes no room in the layout and
 * catches no clicks. Not a live region: screen readers would announce every
 * change of speaker.
 */
const SpeakingBanner = (): React.JSX.Element => {
	const speaker = useAppSelector(hiddenActiveSpeakerSelector);
	const [ shownId, setShownId ] = useState<string | undefined>();
	const shownPeer = useAppSelector((state) => (shownId ? state.peers[shownId] : undefined));
	const lastName = useRef('');

	useEffect(() => {
		if (speaker) {
			setShownId(speaker.id);

			return;
		}

		const timeout = setTimeout(() => setShownId(undefined), SPEAKING_BANNER_LINGER_MS);

		return () => clearTimeout(timeout);
	}, [ speaker?.id ]);

	if (shownPeer) lastName.current = shownPeer.displayName || shownPeer.id;

	return (
		<Fade in={Boolean(shownPeer)} unmountOnExit>
			<Banner data-testid='speaking-banner'>
				<RecordVoiceOverIcon sx={{ fontSize: 18 }} />
				<Text>{ isSpeakingLabel(lastName.current) }</Text>
			</Banner>
		</Fade>
	);
};

export default SpeakingBanner;
