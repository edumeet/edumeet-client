import { attendanceNoticeLabel } from '../../components/translated/translatedComponents';
import { Logger } from '../../utils/Logger';
import { AttendanceList } from '../../utils/types';
import { roomActions } from '../slices/roomSlice';
import { notificationsActions } from '../slices/notificationsSlice';
import { AppThunk } from '../store';

const logger = new Logger('AttendanceActions');

export const attendanceKept = (days?: number): AppThunk<void> => (dispatch, getState): void => {
	if (days && !getState().room.attendanceDays) {
		dispatch(notificationsActions.enqueueNotification({
			message: attendanceNoticeLabel(days),
			options: { variant: 'info', autoHideDuration: 10_000, style: { maxWidth: 480, flexWrap: 'nowrap' } }
		}));
	}

	dispatch(roomActions.updateRoom({ attendanceDays: days }));
};

export const getAttendanceLists = (roomId: number, limit: number, skip: number): AppThunk<Promise<{ total: number, data: AttendanceList[] } | undefined>> => async (
	_dispatch,
	_getState,
	{ managementService }
): Promise<{ total: number, data: AttendanceList[] } | undefined> => {
	logger.debug('getAttendanceLists() [roomId:%s]', roomId);

	try {
		return await (await managementService).service('attendanceLists').find({ query: { roomId, $limit: limit, $skip: skip } });
	} catch (error) {
		logger.warn('getAttendanceLists() [error:%o]', error);
	}
};

export const getAttendanceList = (id: number): AppThunk<Promise<AttendanceList | undefined>> => async (
	_dispatch,
	_getState,
	{ managementService }
): Promise<AttendanceList | undefined> => {
	logger.debug('getAttendanceList() [id:%s]', id);

	try {
		return await (await managementService).service('attendanceLists').get(id);
	} catch (error) {
		logger.warn('getAttendanceList() [error:%o]', error);
	}
};
