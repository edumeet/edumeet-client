import { useRef } from 'react';
import { styled } from '@mui/material/styles';
import { Typography } from '@mui/material';
import { useAppSelector } from '../../store/hooks';
import { activeSpeakerIdSelector, selfViewMirroredSelector, spotlightWebcamConsumerSelector } from '../../store/selectors';
import edumeetConfig from '../../utils/edumeetConfig';
import VideoView from '../videoview/VideoView';

// Above dialogs and snackbars, which would otherwise fill the small picture-in-picture window.
const PipDiv = styled('div')({
	position: 'fixed',
	inset: 0,
	zIndex: 2000,
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	backgroundColor: '#000',
	color: '#fff'
});

const PipView = (): React.JSX.Element => {
	const webcams = useAppSelector(spotlightWebcamConsumerSelector);
	const activeSpeakerId = useAppSelector(activeSpeakerIdSelector);
	const webcamEnabled = useAppSelector((state) => state.me.webcamEnabled);
	const mirrored = useAppSelector(selfViewMirroredSelector);
	const myId = useAppSelector((state) => state.me.id);
	const lastSpeakerId = useRef<string | undefined>(undefined);

	// The active speaker is cleared in every pause and can be the user; keeping the last other speaker
	// stops the window from jumping.
	if (activeSpeakerId && activeSpeakerId !== myId) lastSpeakerId.current = activeSpeakerId;

	const speakerId = lastSpeakerId.current;
	const speaker = useAppSelector((state) => (speakerId ? state.peers[speakerId] : undefined));
	const consumer = speaker ? webcams.find((webcam) => webcam.peerId === speakerId) : webcams[0];

	return (
		<PipDiv>
			{ consumer && <VideoView consumer={consumer} contain /> }
			{ !consumer && speaker && <Typography variant='h6' noWrap>{ speaker.displayName || edumeetConfig.title }</Typography> }
			{ !consumer && !speaker && webcamEnabled && <VideoView mirrored={mirrored} contain source='webcam' /> }
			{ !consumer && !speaker && !webcamEnabled && <Typography variant='h6' noWrap>{ edumeetConfig.title }</Typography> }
		</PipDiv>
	);
};

export default PipView;
