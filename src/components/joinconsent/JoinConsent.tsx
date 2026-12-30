import { Link, Typography } from '@mui/material';
import edumeetConfig from '../../utils/edumeetConfig';
import { imprintLabel, joinConsentLabel, privacyPolicyLabel } from '../translated/translatedComponents';

const JoinConsent = (): React.JSX.Element | null => {
	const privacyUrl = (edumeetConfig.privacyUrl ?? '').trim();
	const imprintUrl = (edumeetConfig.imprintUrl ?? '').trim();

	if (!privacyUrl && !imprintUrl) return null;

	return (
		<Typography variant="caption" color="text.secondary" sx={{ mb: 1, textAlign: 'right', textWrap: 'balance' }}>
			{privacyUrl && (
				<>
					{joinConsentLabel()}{' '}
					<Link href={privacyUrl} target="_blank" color="inherit">
						{privacyPolicyLabel()}
					</Link>
				</>
			)}
			{privacyUrl && imprintUrl && ' · '}
			{imprintUrl && (
				<Link href={imprintUrl} target="_blank" color="inherit" sx={{ whiteSpace: 'nowrap' }}>
					{imprintLabel()}
				</Link>
			)}
		</Typography>
	);
};

export default JoinConsent;
