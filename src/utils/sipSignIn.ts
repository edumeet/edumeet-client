export interface RoomSystemCall {
	name: string;
	room: string;
}

// The gateway ids the SIP gateway hands out to the phone.
const GATEWAY_ID = /^[a-z0-9]{1,64}$/;

export const gatewayAddress = (url?: string): string | undefined => {
	const trimmed = url?.trim().replace(/\/+$/, '');

	return trimmed && /^https:\/\//.test(trimmed) ? trimmed : undefined;
};

export const gatewayIdFrom = (search: string): string | undefined => {
	const gwId = new URLSearchParams(search).get('gw') ?? '';

	return GATEWAY_ID.test(gwId) ? gwId : undefined;
};

export const remoteAddress = (gatewayUrl: string, gwId: string): string =>
	`${gatewayUrl}/interact?gwId=${encodeURIComponent(gwId)}`;

// Which call the sign-in is for, as the SIP gateway knows it; undefined when it does not know the call.
export const readRoomSystemCall = async (
	gatewayUrl: string,
	gwId: string,
	fetchFn: typeof fetch = fetch
): Promise<RoomSystemCall | undefined> => {
	try {
		const response = await fetchFn(`${gatewayUrl}/signin/info?gw_id=${encodeURIComponent(gwId)}`);

		if (!response.ok) return undefined;

		const { name, room } = await response.json() as { name?: unknown; room?: unknown };

		if (typeof name !== 'string' || typeof room !== 'string' || !room) return undefined;

		return { name, room };
	} catch {
		return undefined;
	}
};

// A page navigation, not a request: the SIP gateway answers with the remote control page of the call.
export const handOverSignIn = (gatewayUrl: string, gwId: string, token: string, doc: Document = document): void => {
	const form = doc.createElement('form');

	form.method = 'post';
	form.action = `${gatewayUrl}/signin`;

	for (const [ name, value ] of [ [ 'gw_id', gwId ], [ 'token', token ] ]) {
		const input = doc.createElement('input');

		input.type = 'hidden';
		input.name = name;
		input.value = value;
		form.appendChild(input);
	}

	doc.body.appendChild(form);
	form.submit();
};
