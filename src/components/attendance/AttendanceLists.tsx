import { useEffect, useMemo, useState } from 'react';
// eslint-disable-next-line camelcase
import { MaterialReactTable, type MRT_ColumnDef } from 'material-react-table';
import { Box, Button, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { saveAs } from 'file-saver';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { getAttendanceList, getAttendanceLists } from '../../store/actions/attendanceActions';
import { attendanceCsv, attendanceFileName } from '../../utils/attendanceCsv';
import { attendanceXlsx, XLSX_TYPE } from '../../utils/attendanceXlsx';
import { formatDurationUnits } from '../../utils/formatDuration';
import { intl } from '../../utils/intlManager';
import { useMRTLocalization } from '../../utils/mrtLocalization';
import { AttendanceList } from '../../utils/types';
import GenericDialog from '../genericdialog/GenericDialog';
import { attendanceAccountNameLabel, attendanceDeletedOnLabel, attendanceDownloadExcelLabel, attendanceDownloadLabel, attendanceJoinedLabel, attendanceLeftLabel, attendanceListsLabel, attendanceMinutesLabel, attendanceNameLabel, attendancePeopleLabel, attendancePresentLabel, attendanceTotalLabel, closeLabel, emailFieldLabel, guestLabel, startsAtLabel, titleLabel } from '../translated/translatedComponents';

const dateTime = (ms: number): string => intl.formatDate(ms, { dateStyle: 'medium', timeStyle: 'short' });
const time = (ms: number | null): string => (ms === null ? '' : intl.formatTime(ms, { timeStyle: 'short' }));

interface AttendanceListsProps {
	roomId: number;
	roomName: string;
	enabled: boolean;
}

const AttendanceLists = ({ roomId, roomName, enabled }: AttendanceListsProps): React.JSX.Element | null => {
	const dispatch = useAppDispatch();
	const localization = useMRTLocalization();
	const locale = useAppSelector((state) => state.settings.locale);
	const [ pagination, setPagination ] = useState({ pageIndex: 0, pageSize: 10 });
	const [ page, setPage ] = useState<{ total: number, data: AttendanceList[] }>();
	const [ list, setList ] = useState<AttendanceList>();

	useEffect(() => {
		dispatch(getAttendanceLists(roomId, pagination.pageSize, pagination.pageIndex * pagination.pageSize)).then(setPage);
	}, [ roomId, pagination ]);

	// eslint-disable-next-line camelcase
	const columns = useMemo<MRT_ColumnDef<AttendanceList>[]>(() => [
		{ accessorKey: 'startedAt', header: startsAtLabel(), size: 170, Cell: ({ row }) => dateTime(row.original.startedAt) },
		{ accessorKey: 'title', header: titleLabel(), size: 200 },
		{ accessorKey: 'peopleCount', header: attendancePeopleLabel(), size: 90 },
	], [ locale ]);

	if (!page || (!enabled && page.total === 0)) return null;

	const labels = {
		name: attendanceNameLabel(),
		accountName: attendanceAccountNameLabel(),
		email: emailFieldLabel(),
		joined: attendanceJoinedLabel(),
		left: attendanceLeftLabel(),
		minutes: attendanceMinutesLabel(),
	};

	const downloadCsv = (of: AttendanceList): void =>
		saveAs(new Blob([ attendanceCsv(of, labels, intl.locale) ], { type: 'text/csv;charset=utf-8' }), attendanceFileName(roomName, of.startedAt, 'csv'));

	const downloadExcel = (of: AttendanceList): void =>
		saveAs(new Blob([ attendanceXlsx(of, labels, attendanceListsLabel()) ], { type: XLSX_TYPE }), attendanceFileName(roomName, of.startedAt, 'xlsx'));

	return (
		<>
			<h4>{attendanceListsLabel()}</h4>
			<MaterialReactTable
				localization={localization}
				columns={columns}
				data={page.data}
				manualPagination
				rowCount={page.total}
				onPaginationChange={setPagination}
				state={{ pagination }}
				enableTopToolbar={false}
				enableSorting={false}
				enableColumnActions={false}
				muiPaginationProps={{ rowsPerPageOptions: [ 10, 20, 50 ] }}
				muiTableBodyRowProps={({ row }) => ({
					onClick: () => dispatch(getAttendanceList(row.original.id)).then(setList),
					sx: { cursor: 'pointer' }
				})}
			/>
			{ list && (
				<GenericDialog
					maxWidth='md'
					onClose={() => setList(undefined)}
					title={<span dir='auto'>{list.title ?? roomName}, {intl.formatDateTimeRange(list.startedAt, list.endedAt ?? Date.now(), { dateStyle: 'medium', timeStyle: 'short' })}</span>}
					content={
						<>
							<TableContainer>
								<Table size='small'>
									<TableHead>
										<TableRow>
											<TableCell>{attendanceNameLabel()}</TableCell>
											<TableCell>{attendanceAccountNameLabel()}</TableCell>
											<TableCell>{emailFieldLabel()}</TableCell>
											<TableCell>{attendancePresentLabel()}</TableCell>
											<TableCell>{attendanceTotalLabel()}</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{ list.people?.map((person, index) => (
											<TableRow key={index}>
												<TableCell><span dir='auto'>{person.name}</span> { person.guest && <Chip size='small' label={guestLabel()} /> }</TableCell>
												<TableCell dir='auto'>{person.accountName}</TableCell>
												<TableCell>{person.email}</TableCell>
												<TableCell>{ person.stays.map(({ joinedAt, leftAt }) => <div key={joinedAt}>{time(joinedAt)} - {time(leftAt)}</div>) }</TableCell>
												<TableCell>{formatDurationUnits(person.seconds)}</TableCell>
											</TableRow>
										)) }
									</TableBody>
								</Table>
							</TableContainer>
							<Typography variant='caption' color='text.secondary'>{attendanceDeletedOnLabel(list.expiresAt)}</Typography>
						</>
					}
					actions={
						<Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 1 }}>
							<Button size='small' variant='outlined' onClick={() => downloadExcel(list)}>{attendanceDownloadExcelLabel()}</Button>
							<Button size='small' variant='outlined' onClick={() => downloadCsv(list)}>{attendanceDownloadLabel()}</Button>
							<Button size='small' variant='contained' onClick={() => setList(undefined)}>{closeLabel()}</Button>
						</Box>
					}
				/>
			)}
		</>
	);
};

export default AttendanceLists;
