import { Box, IconButton, Paper, styled } from '@mui/material';
import { Peer } from '../../store/slices/peersSlice';
import PanIcon from '@mui/icons-material/BackHand';
import E2eeIndicator from '../e2eeindicator/E2eeIndicator';
import { useAppDispatch, useAppSelector, usePeerConsumers, usePermissionSelector } from '../../store/hooks';
import { permissions } from '../../utils/roles';
import { lowerPeerHand } from '../../store/actions/peerActions';
import Volume from '../volume/Volume';
import { useState } from 'react';
import PeerMenu from '../peermenu/PeerMenu';
import ScreenShareIcon from '@mui/icons-material/ScreenShareOutlined';
import MicUnMutedIcon from '@mui/icons-material/MicNoneOutlined';
import WebcamIcon from '@mui/icons-material/VideocamOutlined';
import MoreButton from '../controlbuttons/MoreButton';
import { roomSessionsActions } from '../../store/slices/roomSessionsSlice';
import RecordIcon from '../recordicon/RecordIcon';
import PeerMediaIndicator from '../rtpquality/PeerMediaIndicator';
import ModeratorIcon from '../moderatoricon/ModeratorIcon';
import SignedInIcon from '../signedinicon/SignedInIcon';
import { peerPictureUrl } from '../../utils/imageUrl';

interface ListPeerProps {
	peer: Peer;
	isModerator: boolean;
}

const StyledIcons = styled(Box)(({ theme }) => ({
	display: 'flex',
	gap: theme.spacing(0.5),
	marginRight: theme.spacing(0.5),
	paddingLeft: theme.spacing(0.5),
	paddingRight: theme.spacing(0.5),
	paddingTop: theme.spacing(0.25),
	paddingBottom: theme.spacing(0.25),
	borderRadius: theme.roundedness,
	backgroundColor: theme.sideContentItemDarkColor,
}));

interface PeerDivProps {
	selected: number;
}

const PeerDiv = styled(Paper)<PeerDivProps>(({ selected, theme }) => ({
	display: 'flex',
	padding: theme.spacing(0.25),
	marginTop: theme.spacing(0.5),
	alignItems: 'center',
	backgroundColor: selected ? theme.sideContentItemDarkColor : theme.sideContentItemColor,
}));

const PeerInfoDiv = styled(Box)(({ theme }) => ({
	display: 'flex',
	marginLeft: theme.spacing(1),
	flexGrow: 1,
}));

const PeerAvatar = styled('img')({
	borderRadius: '50%',
	height: '1.5rem',
	width: '1.5rem',
	objectFit: 'cover',
	alignSelf: 'center',
});

const ListPeer = ({ peer, isModerator }: ListPeerProps): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const { micConsumer, webcamConsumer, screenConsumer } = usePeerConsumers(peer.id);
	const [ moreAnchorEl, setMoreAnchorEl ] = useState<HTMLElement | null>();
	const handleMenuClose = () => setMoreAnchorEl(null);

	const isSelected = useAppSelector((state) => state.roomSessions[peer.sessionId].selectedPeers.includes(peer.id));
	const e2eeEnabled = useAppSelector((state) => state.room.e2eeEnabled);
	const peerSecured = useAppSelector((state) => Boolean(state.e2ee.securedPeers[peer.id]));
	const peerIdentityChanged = useAppSelector((state) => Boolean(state.e2ee.identityChangedPeers[peer.id]));
	const canChat = usePermissionSelector(permissions.SEND_CHAT);
	const chatEnabled = useAppSelector((state) => state.room.chatEnabled);

	const shouldShow = Boolean(isModerator || micConsumer || (chatEnabled && canChat));
	const hasAudio = micConsumer && !micConsumer.localPaused && !micConsumer.remotePaused;
	const hasVideo = webcamConsumer && !webcamConsumer.localPaused && !webcamConsumer.remotePaused;
	const hasScreen = screenConsumer && !screenConsumer.localPaused && !screenConsumer.remotePaused;

	return (
		<>
			<PeerDiv selected={isSelected ? 1 : 0} onClick={() => {
				if (isSelected) dispatch(roomSessionsActions.deselectPeer({ sessionId: peer.sessionId, peerId: peer.id }));
				else dispatch(roomSessionsActions.selectPeer({ sessionId: peer.sessionId, peerId: peer.id }));
			}}>
				<PeerAvatar src={peerPictureUrl(peer.picture) ?? '/images/buddy.svg'} referrerPolicy='no-referrer' />
				{ peer.recording && <RecordIcon color='error' /> }
				{ peer.raisedHand &&
					<IconButton
						disabled={!isModerator || peer.raisedHandInProgress}
						onClick={(event): void => {
							event.stopPropagation();
							dispatch(lowerPeerHand(peer.id));
						}}
						size='small'
					>
						<PanIcon fontSize='small' />
					</IconButton>
				}
				<PeerInfoDiv>
					{ peer.displayName }
					<SignedInIcon peerId={peer.id} />
					{ peer.moderator && <ModeratorIcon /> }
				</PeerInfoDiv>
				<StyledIcons>
					{ e2eeEnabled && <E2eeIndicator peer peerSecured={peerSecured} identityChanged={peerIdentityChanged} small /> }
					{ hasScreen && /* <StyledChip disabled label={ */ <ScreenShareIcon fontSize='small' /> /* } variant='filled' size='small' /> */ }
					{ hasVideo && /* <StyledChip disabled label={ */ <WebcamIcon fontSize='small' /> /* } variant='filled' size='small' /> */ }
					{ hasAudio && /* <StyledChip disabled label={ */ <MicUnMutedIcon fontSize='small' /> /* } variant='filled' size='small' /> */ }
					<PeerMediaIndicator
						displayName={peer.displayName ?? ''}
						videoConsumerId={webcamConsumer?.id ?? screenConsumer?.id}
						audioConsumerId={micConsumer?.id}
					/>
				</StyledIcons>
				{ micConsumer && <Volume consumer={micConsumer} small /> }
				<MoreButton
					onClick={(event): void => {
						event.stopPropagation();
						setMoreAnchorEl(event.currentTarget);
					}}
					type='iconbutton'
					size='small'
				/>
			</PeerDiv>
			{ shouldShow && <PeerMenu anchorEl={moreAnchorEl} peerId={peer.id} onClick={handleMenuClose} /> }
		</>
	);
};

export default ListPeer;
