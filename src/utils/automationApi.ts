import type { RootState } from '../store/store';
import { lock, promotePeer, promotePeers, signInWithToken, signOutHere, unlock } from '../store/actions/permissionsActions';
import { closeMeeting } from '../store/actions/roomActions';
import { muteAll, stopAllScreenshare, stopAllVideo } from '../store/actions/peerActions';
import { startBotJob, stopBotJob } from '../store/actions/botJobActions';
import { BotJobState, BotJobType, botJobMenuEntries, kindsOf, providerBotPresent } from './botJobs';
import { permissions } from './roles';
import edumeetConfig from './edumeetConfig';
import type { EdumeetConfig } from './types';
import { gatewayAddress } from './sipSignIn';

export interface AutomationBotJob {
	type: BotJobType;
	provider: string;
	state: BotJobState | null;
	botPresent: boolean;
}

export interface AutomationState {
	roomState: string;
	signIn: { available: boolean; signedIn: boolean; gateway: string | null };
	moderator: {
		canPromote: boolean;
		canLock: boolean;
		canModerate: boolean;
		locked: boolean;
		lobby: Array<{ id: string; name: string | null }>;
		encrypted: boolean;
		botJobs: AutomationBotJob[];
	};
}

/* eslint-disable no-unused-vars */
export interface EdumeetAutomation {
	state(): AutomationState;
	signIn(token: string): Promise<boolean>;
	signOut(): Promise<boolean>;
	admit(peerId: string): Promise<boolean>;
	admitAll(): Promise<boolean>;
	lock(): Promise<boolean>;
	unlock(): Promise<boolean>;
	closeMeeting(): Promise<boolean>;
	muteAll(): Promise<boolean>;
	stopAllVideo(): Promise<boolean>;
	stopAllScreenshare(): Promise<boolean>;
	startBotJob(type: string): Promise<boolean>;
	stopBotJob(type: string): Promise<boolean>;
}

declare global {
	interface Window {
		edumeetAutomation?: EdumeetAutomation;
	}
}

interface AutomationStore {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	dispatch: (action: any) => any;
	getState: () => RootState;
}
/* eslint-enable no-unused-vars */

type SignInConfig = Pick<EdumeetConfig, 'loginEnabled' | 'managementUrl' | 'sipGatewayUrl'>;

// For a script that drives the page, such as the browser of a SIP room system: the actions of the
// buttons, without their dialogs. An action the peer may not take, or one outside the meeting, gives false.
export const createAutomationApi = (store: AutomationStore, config: SignInConfig = edumeetConfig): EdumeetAutomation => {
	const has = (permission: string): boolean => store.getState().permissions.permissions.includes(permission);
	const joined = (): boolean => store.getState().room.state === 'joined';
	const signInAvailable = (): boolean => Boolean(config.loginEnabled && config.managementUrl);
	const gatewayUrl = gatewayAddress(config.sipGatewayUrl);
	// The SIP gateway whose phones may hand a sign-in to this page: a phone of another gateway has no sign-in page here.
	const gateway = gatewayUrl ? new URL(gatewayUrl).origin : null;

	// The entries of the More menu, for those who can use them: the room server takes a job only
	// from a signed-in moderator.
	const botJobEntries = (): Array<{ type: BotJobType; providerId?: number; jobId?: string; info: AutomationBotJob }> => {
		const { botJobs: { providers, jobs }, permissions: { loggedIn } } = store.getState();

		if (!config.loginEnabled || !loggedIn || !has(permissions.MODERATE_ROOM)) return [];

		return botJobMenuEntries(providers, jobs).map(({ type, stopJobId }) => {
			const job = jobs.find(({ id }) => id === stopJobId);
			const provider = providers.find((candidate) => kindsOf(candidate).includes(type));

			return {
				type,
				providerId: provider?.id,
				jobId: stopJobId,
				info: {
					type,
					provider: job?.label ?? provider?.label ?? '',
					state: job?.state ?? null,
					botPresent: provider !== undefined && providerBotPresent(jobs, provider.id)
				}
			};
		});
	};

	const moderate = (permission: string, action: () => unknown) => async (): Promise<boolean> => {
		if (!joined() || !has(permission)) return false;

		await store.dispatch(action());

		return true;
	};

	return {
		state: (): AutomationState => {
			const state = store.getState();
			const canPromote = has(permissions.PROMOTE_PEER);

			return {
				roomState: state.room.state,
				signIn: { available: signInAvailable() && Boolean(gateway), signedIn: state.permissions.loggedIn, gateway },
				moderator: {
					canPromote,
					canLock: has(permissions.CHANGE_ROOM_LOCK),
					canModerate: has(permissions.MODERATE_ROOM),
					locked: state.permissions.locked,
					lobby: canPromote ? state.lobbyPeers.map(({ id, displayName }) => ({ id, name: displayName ?? null })) : [],
					encrypted: Boolean(state.room.e2eeEnabled),
					botJobs: botJobEntries().map(({ info }) => info)
				}
			};
		},
		signIn: async (token: string): Promise<boolean> => {
			if (!signInAvailable() || typeof token !== 'string' || !token) return false;

			return Boolean(await store.dispatch(signInWithToken(token)));
		},
		signOut: async (): Promise<boolean> => {
			await store.dispatch(signOutHere());

			return true;
		},
		admit: async (peerId: string): Promise<boolean> => {
			if (!joined() || !has(permissions.PROMOTE_PEER)) return false;
			if (!store.getState().lobbyPeers.some((peer) => peer.id === peerId)) return false;

			await store.dispatch(promotePeer(peerId));

			return true;
		},
		admitAll: moderate(permissions.PROMOTE_PEER, promotePeers),
		lock: moderate(permissions.CHANGE_ROOM_LOCK, lock),
		unlock: moderate(permissions.CHANGE_ROOM_LOCK, unlock),
		closeMeeting: moderate(permissions.MODERATE_ROOM, closeMeeting),
		muteAll: moderate(permissions.MODERATE_ROOM, muteAll),
		stopAllVideo: moderate(permissions.MODERATE_ROOM, stopAllVideo),
		stopAllScreenshare: moderate(permissions.MODERATE_ROOM, stopAllScreenshare),
		startBotJob: async (type: string): Promise<boolean> => {
			const entry = joined() ? botJobEntries().find((candidate) => candidate.type === type) : undefined;

			if (!entry || entry.jobId) return false;

			await store.dispatch(startBotJob(entry.type, entry.providerId));

			return true;
		},
		stopBotJob: async (type: string): Promise<boolean> => {
			const entry = joined() ? botJobEntries().find((candidate) => candidate.type === type) : undefined;

			if (!entry?.jobId) return false;

			await store.dispatch(stopBotJob(entry.jobId));

			return true;
		}
	};
};
