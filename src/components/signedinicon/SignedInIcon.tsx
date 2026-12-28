import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import { useAppSelector } from '../../store/hooks';
import { signedInPeer } from '../../store/slices/signedInPeersSlice';
import IndicatorTooltip from '../indicatortooltip/IndicatorTooltip';
import { signedInAsLabel, signedInLabel } from '../translated/translatedComponents';

interface SignedInIconProps {
	peerId: string;
}

const SignedInIcon = ({ peerId }: SignedInIconProps): React.JSX.Element | null => {
	const signedIn = useAppSelector((state) => signedInPeer(state.signedInPeers, peerId));

	if (!signedIn) return null;

	const label = signedIn.accountName ? signedInAsLabel(signedIn.accountName) : signedInLabel();

	return (
		<IndicatorTooltip title={label}>
			<BadgeOutlinedIcon
				fontSize='small'
				color='primary'
				aria-label={label}
				aria-hidden={false}
				role='img'
				sx={{ alignSelf: 'center', ml: 0.5 }}
				onClick={(event) => event.stopPropagation()}
			/>
		</IndicatorTooltip>
	);
};

export default SignedInIcon;
