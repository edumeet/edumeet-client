import {
	useAppDispatch,
	useAppSelector,
	usePeerConsumers,
} from '../../store/hooks';
import {
	activeSpeakerIdSelector,
	activeSpeakerIsAudioOnlySelector,
	audioOnlySessionPeersSelector,
	spotlightAudioOnlyPeersSelector,
} from '../../store/selectors';
import VideoBox from '../videobox/VideoBox';
import { uiActions } from '../../store/slices/uiSlice';
import DisplayName from '../displayname/DisplayName';
import Volume from '../volume/Volume';
import AudioOnlyGroup from './AudioOnlyGroup';

interface AudioPeerBoxProps {
  peer: { id: string; displayName?: string };
  activeSpeakerId: string|undefined;
  style: { width?: string | number; height?: string | number };
}

const AudioPeerBox = ({ peer, activeSpeakerId, style }: AudioPeerBoxProps): React.JSX.Element => {
	// Correct hook usage: top-level of a component
	const consumers = usePeerConsumers(peer.id);
	const micConsumer = consumers?.micConsumer;

	return (
		<VideoBox
			activeSpeaker={peer.id === activeSpeakerId}
			order={10}
			width={style.width}
			height={style.height}
		>
			{micConsumer && <Volume consumer={micConsumer} />}
			<DisplayName displayName={peer?.displayName} peerId={peer.id} />
		</VideoBox>
	);
};

interface PeersProps {
	style: Record<'width' | 'height', number>
}

const Peers = ({ style }: PeersProps): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const participantListOpen = useAppSelector((state) => state.ui.participantListOpen);
	const openUsersTab = () => dispatch(uiActions.setUi({ participantListOpen: !participantListOpen }));
	const groupAudioOnly = useAppSelector((state) => state.settings.groupAudioOnly);
	const hideNonVideo = useAppSelector((state) => state.settings.hideNonVideo);
	const activeSpeaker = useAppSelector(activeSpeakerIsAudioOnlySelector);
	const audioOnlyPeers = useAppSelector(audioOnlySessionPeersSelector);
	const spotlightAudioOnlyPeers = useAppSelector(spotlightAudioOnlyPeersSelector);

	const audioactivespeaker = useAppSelector(activeSpeakerIdSelector);

	return (
		<>
			{ !hideNonVideo && groupAudioOnly && audioOnlyPeers.length > 0 && 
				<VideoBox
					activeSpeaker={activeSpeaker}
					order={10}
					width={style.width}
					height={style.height}
				>
					<AudioOnlyGroup onClick={openUsersTab} />
				</VideoBox>
			}
			{ !hideNonVideo && !groupAudioOnly &&
				spotlightAudioOnlyPeers.map((peer) => (
					
					<AudioPeerBox
						key={peer.id} // Don't forget a unique key!
						peer={peer}
						activeSpeakerId={audioactivespeaker}
						style={style}
					/>
				
				))
			}
		</>
	);
};

export default Peers;
