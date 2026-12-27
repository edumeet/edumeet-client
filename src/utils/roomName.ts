import { nativeBridge } from './nativeApp';

const ROOM_NAME_KEY = 'edumeet.roomName';

// The room name on the landing page, kept in its history entry: Back and a reload show the same name, a newly
// opened page a new one. Back in the phone apps opens the page anew, so there it is kept until the app is closed.
export const savedRoomName = (): string =>
	(nativeBridge() ? sessionStorage.getItem(ROOM_NAME_KEY) : window.history.state?.roomName) ?? '';

export const saveRoomName = (roomName: string): void => {
	if (roomName === savedRoomName()) return;

	if (nativeBridge()) sessionStorage.setItem(ROOM_NAME_KEY, roomName);
	else window.history.replaceState({ ...window.history.state, roomName }, '');
};

// In the phone apps the landing page shows the room opened last, also when a link opened it.
export const saveOpenedRoomName = (roomName: string): void => {
	if (nativeBridge()) saveRoomName(roomName);
};
