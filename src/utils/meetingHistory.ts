import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import type { RoomConnectionState } from '../store/slices/roomSlice';

// A meeting has its own entry in the browser history, on top of the one of the join page. Back then stays
// in the page and can ask, also when the room was opened by its link.
const MEETING_ENTRY = { inMeeting: true };

const isMeetingEntry = (state: unknown): boolean => (state as typeof MEETING_ENTRY | null)?.inMeeting === true;

export const useMeetingHistoryEntry = (): void => {
	const { state } = useLocation();
	const navigate = useNavigate();
	const inApp = useAppSelector((root) => root.nativeApp.inApp);

	useEffect(() => {
		// In a frame the page around it can add entries on top of ours, and going back would remove those.
		if (inApp || window.parent !== window || isMeetingEntry(state)) return;

		navigate({ search: window.location.search, hash: window.location.hash }, { state: MEETING_ENTRY });
	}, []);
};

// Goes back to the entry of the join page when the meeting is over or the page was loaded again.
export const useRemovedMeetingHistoryEntry = (roomState: RoomConnectionState): boolean => {
	const removed = !isMeetingEntry(useLocation().state);
	const navigate = useNavigate();
	const inMeeting = roomState === 'joined' || roomState === 'lobby';

	useEffect(() => {
		if (!removed && !inMeeting) navigate(-1);
	}, [ removed, inMeeting ]);

	return removed;
};
