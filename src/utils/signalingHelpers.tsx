import edumeetConfig from './edumeetConfig';

/**
 * Function to create the url for the signaling server.
 *
 * The reconnect key, the sign-in token and the meeting token are not in it: they travel in the
 * handshake body (SignalingAuth), because a proxy logs the address of a request.
 * 
 * @param peerId - The id of this client.
 * @param roomId - The id of the room.
 * @param headless - Whether this client is a headless recorder page, kept out of the participants.
 * @param botType - What kind of bot the headless page is (recorder, transcriber, streamer).
 * @param botSession - The breakout session a bot is sent to; the main room when absent.
 * @param botId - The bot a provider started this page as.
 * @returns {string} The url of the signaling server.
 */
export const getSignalingUrl = (peerId: string, roomId: string, headless = false, botType?: string, botSession?: string, botId?: string): string => {
	const hostname = edumeetConfig.serverHostname || window.location.hostname;
	const tenantFqdn = encodeURIComponent(window.location.hostname);
	const port = import.meta.env.PROD ? edumeetConfig.productionPort : edumeetConfig.developmentPort;

	let botParams = '';

	if (headless) botParams += '&headless=1';
	if (headless && botType) botParams += `&botType=${encodeURIComponent(botType)}`;
	if (headless && botSession) botParams += `&session=${encodeURIComponent(botSession)}`;
	if (headless && botId) botParams += `&botId=${encodeURIComponent(botId)}`;

	return `wss://${hostname}:${port}/?peerId=${peerId}&roomId=${roomId}&tenantFqdn=${tenantFqdn}${botParams}`;
};

export class SocketTimeoutError extends Error {
	constructor(message: string) {
		super(message);

		this.name = 'SocketTimeoutError';
		this.stack = (new Error(message)).stack;
	}
}
