import { useEffect, useMemo, useRef, useState } from 'react';
// eslint-disable-next-line camelcase
import { MaterialReactTable, type MRT_ColumnDef } from 'material-react-table';
import { useMRTLocalization } from '../../../utils/mrtLocalization';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Chip,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	FormControl,
	FormControlLabel,
	InputLabel,
	MenuItem,
	Select,
	Switch,
	TextField,
	Typography
} from '@mui/material';
import { isMeetingOver } from '../../../utils/meetingOccurrences';
import { DEFAULT_MEETING_MINUTES, endAfter, meetingMinutes } from '../../../utils/meetingDuration';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import moment, { Moment } from 'moment';
import { Meeting, MeetingAttendee, MeetingOccurrenceRsvp, MeetingPartstat, Room, User, Tenant } from '../../../utils/types';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { findLocale, invitationLocales } from '../../../utils/intlManager';
import { browserTimezone, instantToWallClock, timezoneOptions, wallClockToInstant } from '../../../utils/timezones';
import { toMomentLocale } from '../../../utils/momentLocale';
import LanguageName from '../../languageselector/LanguageName';
import {
	createData,
	deleteData,
	getData,
	getDataByRoomId,
	getInviteServerStatus,
	getUserByEmail,
	patchData,
	persistResolvedUser
} from '../../../store/actions/managementActions';
import {
	addAttendeeLabel,
	addNewLabel,
	applyLabel,
	attendeeAlreadyAddedLabel,
	attendeeResolveErrorLabel,
	attendeesLabel,
	cancelLabel,
	deleteLabel,
	descLabel,
	endsAtLabel,
	inviteLanguageLabel,
	inviteServerNotConfiguredLabel,
	meetingsLabel,
	partstatAcceptedLabel,
	partstatDeclinedLabel,
	partstatNeedsActionLabel,
	partstatTentativeLabel,
	repeatDailyLabel,
	repeatIntervalLabel,
	repeatMonthlyLabel,
	repeatNeverLabel,
	repeatWeeklyLabel,
	repeatCountLabel,
	repeatsLabel,
	showPastMeetingsLabel,
	roomLabel,
	scheduleMeetingLabel,
	selectButtonLabel,
	startsAtLabel,
	timezoneLabel,
	localTimeHintLabel,
	meetingTokenLabel,
	titleLabel,
	userEmailLabel
} from '../../translated/translatedComponents';

type RepeatMode = 'NEVER' | 'DAILY' | 'WEEKLY' | 'MONTHLY';

// Maps a UI locale code ("pl", "pl-pl", "en-us", etc.) to a translation file code
// matching localeList entries; falls back to "en" if nothing matches.
// The server-side email template lookup (getTemplate in invites/templates/index.ts)
// falls back to English too when a template isn't present.
const mapUiLocaleToFile = (uiLocale: string | undefined): string => {
	if (!uiLocale) return 'en';

	return findLocale(uiLocale)?.file ?? 'en';
};

const partstatLabel = (p?: MeetingPartstat): string => {
	switch (p) {
		case 'ACCEPTED': return partstatAcceptedLabel();
		case 'DECLINED': return partstatDeclinedLabel();
		case 'TENTATIVE': return partstatTentativeLabel();
		default: return partstatNeedsActionLabel();
	}
};

const partstatColor = (p?: MeetingPartstat): 'success' | 'error' | 'warning' | 'default' => {
	switch (p) {
		case 'ACCEPTED': return 'success';
		case 'DECLINED': return 'error';
		case 'TENTATIVE': return 'warning';
		default: return 'default';
	}
};

// The pickers hold the meeting zone's wall clock as a browser-local moment: the fields
// are what the organizer typed, the instant is derived from them plus the chosen zone.
const wallClockMoment = (ms: number, tz: string): Moment => moment(instantToWallClock(ms, tz));

const instantOf = (wall: Moment, tz: string): number => wallClockToInstant({
	year: wall.year(),
	month: wall.month(),
	day: wall.date(),
	hour: wall.hour(),
	minute: wall.minute()
}, tz);

const formatInZone = (ms: number, tz: string): string => {
	const text = wallClockMoment(ms, tz).format('YYYY-MM-DD HH:mm');

	return tz === browserTimezone() ? text : `${text} ${tz}`;
};

// The largest values the management server accepts in a rule.
const MAX_REPEAT_INTERVAL = 999;
const MAX_REPEAT_COUNT = 9999;
// The management server's limits for a meeting.
const MAX_MEETING_TITLE_LENGTH = 255;
const MAX_MEETING_DESCRIPTION_LENGTH = 10000;

const repeatValue = (value: number, max: number): number => Math.min(max, Math.max(1, value || 1));

const buildRrule = (mode: RepeatMode, interval: number, count: number): string | undefined => {
	if (mode === 'NEVER') return undefined;

	return `FREQ=${mode};INTERVAL=${repeatValue(interval, MAX_REPEAT_INTERVAL)};COUNT=${repeatValue(count, MAX_REPEAT_COUNT)}`;
};

const parseRrule = (rrule?: string): { mode: RepeatMode, interval: number, count: number } => {
	if (!rrule) return { mode: 'NEVER', interval: 1, count: 10 };
	const parts: Record<string, string> = {};

	rrule.split(';').forEach((p) => {
		const [ k, v ] = p.split('=');

		if (k) parts[k.toUpperCase()] = v;
	});
	const freq = (parts.FREQ ?? 'NEVER') as RepeatMode;
	const mode: RepeatMode = freq === 'DAILY' || freq === 'WEEKLY' || freq === 'MONTHLY' ? freq : 'NEVER';

	return {
		mode,
		interval: parseInt(parts.INTERVAL ?? '1', 10) || 1,
		count: parseInt(parts.COUNT ?? '10', 10) || 10
	};
};

export interface MeetingsTableProps {
	// When provided, the table renders in "room-scoped" mode:
	// - meetings are fetched via getDataByRoomId(roomId, 'meetings')
	// - the Room column is hidden in the table
	// - the Room dropdown is hidden in the dialog (the room is fixed)
	// When omitted, renders the global "all visible meetings" view with a Room column
	// and dropdown.
	roomId?: number;
	// The tenant of that room, for the language a new invitation starts in.
	tenantId?: number;
}

const MeetingsTable = ({ roomId: roomIdProp, tenantId: tenantIdProp }: MeetingsTableProps = {}) => {
	const isRoomScoped = roomIdProp !== undefined;
	const dispatch = useAppDispatch();
	const localization = useMRTLocalization();
	const uiLocale = useAppSelector((state) => state.settings.locale);
	const defaultLocale = mapUiLocaleToFile(uiLocale);
	// `moment` is aliased in vite.config.ts to `moment/min/moment-with-locales`, so all
	// moment locales are pre-registered on the single shared instance. We just compute
	// the moment locale code from the UI locale and pass it as `adapterLocale`.
	const momentLocale = toMomentLocale(defaultLocale);
	const defaultInviteLocale = invitationLocales.some((entry) => entry.file === defaultLocale) ? defaultLocale : 'en';

	const [ data, setData ] = useState<Meeting[]>([]);
	const [ rooms, setRooms ] = useState<Room[]>([]);
	const [ tenants, setTenants ] = useState<Tenant[]>([]);
	const [ users, setUsers ] = useState<User[]>([]);
	const [ isLoading, setIsLoading ] = useState(false);

	const [ open, setOpen ] = useState(false);
	const [ id, setId ] = useState(0);
	// Internal state used only in "all-meetings" mode; in room-scoped mode the prop wins.
	const [ roomIdState, setRoomIdState ] = useState<number | ''>('');
	const roomId: number | '' = isRoomScoped ? (roomIdProp as number) : roomIdState;
	const [ title, setTitle ] = useState('');
	const [ description, setDescription ] = useState('');
	const [ startsAt, setStartsAt ] = useState<Moment | null>(moment()
		.add(1, 'hour')
		.startOf('hour'));
	const [ endsAt, setEndsAt ] = useState<Moment | null>(moment()
		.add(2, 'hour')
		.startOf('hour'));
	const durationMinutes = useRef(DEFAULT_MEETING_MINUTES);
	const [ timezone, setTimezone ] = useState(browserTimezone());
	const [ locale, setLocale ] = useState(defaultInviteLocale);

	// A new invitation starts in the language its tenant writes in, when one is set;
	// the language of the interface is the fallback, as before.
	const tenantLocale = (tenantId?: number | null): string | undefined => {
		const tenant = tenantId != null ? tenants.find((t) => Number(t.id) === Number(tenantId)) : (tenants.length === 1 ? tenants[0] : undefined);

		return tenant?.locale || undefined;
	};

	useEffect(() => {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('tenants')).then((result: any) => {
			if (result?.data) setTenants(result.data);
		});
	}, []);
	const [ repeatMode, setRepeatMode ] = useState<RepeatMode>('NEVER');
	const [ repeatInterval, setRepeatInterval ] = useState(1);
	const [ repeatCount, setRepeatCount ] = useState(10);
	const [ attendees, setAttendees ] = useState<MeetingAttendee[]>([]);
	const [ occurrenceRsvps, setOccurrenceRsvps ] = useState<MeetingOccurrenceRsvp[]>([]);
	const [ showPastMeetings, setShowPastMeetings ] = useState(false);
	// Default true to avoid flashing a false warning before the status loads.
	const [ serverConfigured, setServerConfigured ] = useState(true);

	useEffect(() => {
		dispatch(getInviteServerStatus()).then((s) => setServerConfigured(s.configured));
	}, []);
	const [ attendeeInput, setAttendeeInput ] = useState<User | string | null>(null);
	const [ resolveEmail, setResolveEmail ] = useState('');
	const [ isResolving, setIsResolving ] = useState(false);
	const [ resolveError, setResolveError ] = useState<string | null>(null);

	const roomName = (rid?: number): string => {
		if (!rid) return '';
		const r = rooms.find((x) => x.id === rid);

		return r?.name ?? String(rid);
	};

	const fetchAll = async () => {
		setIsLoading(true);
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const meetings: any = isRoomScoped
			? await dispatch(getDataByRoomId(roomIdProp as number, 'meetings'))
			: await dispatch(getData('meetings'));

		setData((meetings?.data ?? []) as Meeting[]);

		if (!isRoomScoped) {
			// No ownedOnly: the rooms service's filterByRoomOwnership hook already filters
			// correctly per role (regular users → their owned rooms; tenant admins/owners →
			// all tenant rooms; super-admins → all rooms), matching meeting-create auth.
			// Passing ownedOnly=true would also crash on super-admin since their bypass skips
			// the hook that translates the flag into a proper id filter.
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const r: any = await dispatch(getData('rooms'));

			setRooms((r?.data ?? []) as Room[]);
		}

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const u: any = await dispatch(getData('users'));

		setUsers((u?.data ?? []) as User[]);
		setIsLoading(false);
	};

	useEffect(() => {
		fetchAll();
	}, [ roomIdProp ]);

	// eslint-disable-next-line camelcase
	const columns = useMemo<MRT_ColumnDef<Meeting>[]>(
		() => {
			// eslint-disable-next-line camelcase
			const cols: MRT_ColumnDef<Meeting>[] = [
				{ accessorKey: 'id', header: '#' },
				{ accessorKey: 'title', header: titleLabel() },
				{ accessorKey: 'meetingToken', header: meetingTokenLabel() }
			];

			if (!isRoomScoped) {
				cols.push({
					// the row shows the room name, so filtering/sorting/search must
					// use the name too, not the raw roomId
					id: 'roomId',
					accessorFn: (row) => roomName(Number(row.roomId)),
					header: roomLabel()
				});
			}

			cols.push(
				// the accessors below return the same text the row displays, so the
				// column filters and the search box work on what the user can see
				{
					id: 'startsAt',
					header: startsAtLabel(),
					// Coerce to Number — Postgres bigint columns come back as strings;
					// moment() would parse a numeric string as ISO and yield Invalid Date.
					// The YYYY-MM-DD format keeps lexicographic sorting chronological.
					accessorFn: (row) => (row.startsAt ? formatInZone(Number(row.startsAt), row.timezone || browserTimezone()) : '')
				},
				{
					id: 'endsAt',
					header: endsAtLabel(),
					accessorFn: (row) => (row.endsAt ? formatInZone(Number(row.endsAt), row.timezone || browserTimezone()) : '')
				},
				{
					id: 'rrule',
					header: repeatsLabel(),
					accessorFn: (row) => {
						const parsed = parseRrule(row.rrule);

						if (parsed.mode === 'NEVER') return '—';
						let modeLabel = repeatMonthlyLabel();

						if (parsed.mode === 'DAILY') modeLabel = repeatDailyLabel();
						else if (parsed.mode === 'WEEKLY') modeLabel = repeatWeeklyLabel();

						return `${modeLabel} × ${parsed.count}`;
					}
				},
				{
					id: 'attendees',
					header: attendeesLabel(),
					accessorFn: (row) => ((row.attendees ?? []) as MeetingAttendee[]).length
				}
			);

			return cols;
		},
		[ rooms, isRoomScoped ]
	);

	const resetForm = () => {
		setId(0);
		if (!isRoomScoped) {
			setRoomIdState(rooms.length > 0 && rooms[0].id ? Number(rooms[0].id) : '');
		}
		setTitle('');
		setDescription('');
		setStartsAt(moment()
			.add(1, 'hour')
			.startOf('hour'));
		setEndsAt(moment()
			.add(2, 'hour')
			.startOf('hour'));
		durationMinutes.current = DEFAULT_MEETING_MINUTES;
		setTimezone(browserTimezone());
		setLocale(tenantLocale(isRoomScoped ? tenantIdProp : (rooms.length > 0 ? rooms[0].tenantId : undefined)) ?? defaultInviteLocale);
		setRepeatMode('NEVER');
		setRepeatInterval(1);
		setRepeatCount(10);
		setAttendees([]);
		setAttendeeInput(null);
		setResolveEmail('');
		setResolveError(null);
	};

	const handleOpenAdd = () => {
		resetForm();
		setOpen(true);
	};

	const handleOpenEdit = async (m: Meeting) => {
		setId(m.id ?? 0);
		if (!isRoomScoped) setRoomIdState(m.roomId);
		setTitle(m.title ?? '');
		setDescription(m.description ?? '');
		const tz = m.timezone || browserTimezone();

		const storedStart = m.startsAt ? wallClockMoment(Number(m.startsAt), tz) : null;
		const storedEnd = m.endsAt ? wallClockMoment(Number(m.endsAt), tz) : null;

		setStartsAt(storedStart);
		setEndsAt(storedEnd);
		durationMinutes.current = meetingMinutes(storedStart, storedEnd) ?? DEFAULT_MEETING_MINUTES;
		setTimezone(tz);
		setLocale(m.locale ?? defaultInviteLocale);
		const p = parseRrule(m.rrule);

		setRepeatMode(p.mode);
		setRepeatInterval(p.interval);
		setRepeatCount(p.count);
		const list = (m.attendees ?? []) as MeetingAttendee[];

		setAttendees(list);
		setAttendeeInput(null);
		setResolveEmail('');
		setResolveError(null);
		setOpen(true);

		// Fetch per-occurrence exceptions only for recurring meetings that actually have attendees.
		const attendeeIds = list.map((a) => Number(a.id)).filter((n) => !Number.isNaN(n) && n > 0);

		if (m.rrule && attendeeIds.length > 0) {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const res: any = await dispatch(getData('meetingOccurrenceRsvps', { meetingAttendeeId: { $in: attendeeIds } }));
			const rows = (res?.data ?? []) as MeetingOccurrenceRsvp[];

			setOccurrenceRsvps(rows);
		} else {
			setOccurrenceRsvps([]);
		}
	};

	const handleClose = () => setOpen(false);

	const handleResolveAndAdd = () => {
		const email = resolveEmail.trim();

		if (!email) return;
		if (attendees.some((a) => a.email.toLowerCase() === email.toLowerCase())) {
			setResolveError(attendeeAlreadyAddedLabel());

			return;
		}
		setIsResolving(true);
		setResolveError(null);
		dispatch(getUserByEmail(email))
			.then((tdata: unknown) => {
				setIsResolving(false);
				let list: Array<{ id: string | number, email?: string, name?: string }> = [];

				if (Array.isArray(tdata)) {
					list = tdata as Array<{ id: string | number, email?: string, name?: string }>;
				} else if (tdata && typeof tdata === 'object' && 'data' in tdata) {
					const d = (tdata as { data?: unknown }).data;

					if (Array.isArray(d)) list = d as Array<{ id: string | number, email?: string, name?: string }>;
				}
				if (list.length === 0) {
					setAttendees([ ...attendees, { meetingId: id, email } ]);
					setResolveEmail('');

					return;
				}
				const first = list[0];
				const userId = typeof first.id === 'number' ? first.id : parseInt(String(first.id), 10);

				setAttendees([ ...attendees, {
					meetingId: id,
					email,
					userId,
					name: first.name
				} ]);
				dispatch(persistResolvedUser(userId));
				setResolveEmail('');
			})
			.catch(() => {
				setIsResolving(false);
				setResolveError(attendeeResolveErrorLabel());
			});
	};

	const handleAddAttendee = () => {
		if (!attendeeInput) return;
		const email = typeof attendeeInput === 'string' ? attendeeInput.trim() : attendeeInput.email;

		if (!email) return;
		if (attendees.some((a) => a.email.toLowerCase() === email.toLowerCase())) return;
		const newAttendee: MeetingAttendee = {
			meetingId: id,
			email,
			name: typeof attendeeInput === 'string' ? undefined : attendeeInput.name,
			userId: typeof attendeeInput === 'string' ? undefined : attendeeInput.id
		};

		setAttendees([ ...attendees, newAttendee ]);
		setAttendeeInput(null);
	};

	const handleRemoveAttendee = (email: string) => {
		setAttendees(attendees.filter((a) => a.email.toLowerCase() !== email.toLowerCase()));
	};

	const handleSave = async () => {
		if (!title || !startsAt || !endsAt || !roomId) return;
		const rrule = buildRrule(repeatMode, repeatInterval, repeatCount);
		const recurrenceCount = rrule ? repeatCount : undefined;
		const payload: Partial<Meeting> = {
			title,
			description,
			startsAt: instantOf(startsAt, timezone),
			endsAt: instantOf(endsAt, timezone),
			timezone,
			locale,
			rrule,
			recurrenceCount
		};

		if (id === 0) {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const created: any = await dispatch(createData({ ...payload, roomId }, 'meetings'));

			if (created?.id) {
				// Coerce — server returns bigint PKs as strings; attendees service validates meetingId as number.
				const createdMeetingId = Number(created.id);

				await Promise.all(attendees.map((a) => dispatch(createData({
					meetingId: createdMeetingId,
					email: a.email,
					name: a.name,
					userId: a.userId !== undefined ? Number(a.userId) : undefined
				}, 'meetingAttendees'))));
			}
		} else {
			await dispatch(patchData(id, payload, 'meetings'));
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const existingRes: any = await dispatch(getData('meetingAttendees', { meetingId: id }));
			const existing: MeetingAttendee[] = (existingRes?.data ?? []) as MeetingAttendee[];
			const byEmail = new Map(existing.map((a) => [ a.email.toLowerCase(), a ]));

			for (const a of attendees) {
				if (!byEmail.has(a.email.toLowerCase())) {
					await dispatch(createData({
						meetingId: Number(id),
						email: a.email,
						name: a.name,
						userId: a.userId !== undefined ? Number(a.userId) : undefined
					}, 'meetingAttendees'));
				}
			}
			const keptEmails = new Set(attendees.map((a) => a.email.toLowerCase()));

			for (const a of existing) {
				if (!keptEmails.has(a.email.toLowerCase()) && a.id) {
					await dispatch(deleteData(a.id, 'meetingAttendees'));
				}
			}
		}
		setOpen(false);
		await fetchAll();
	};

	const handleDelete = async () => {
		// eslint-disable-next-line no-alert
		if (id !== 0 && confirm('Delete this meeting? Attendees will receive a cancellation.')) {
			await dispatch(deleteData(id, 'meetings'));
			setOpen(false);
			await fetchAll();
		}
	};

	// `rooms` is a dependency even though it is not read here: MRT caches accessorFn
	// results per row and only rebuilds its rows when this array's identity changes,
	// so the room-name column would stay stuck on its placeholder when the rooms
	// fetch resolves after the meetings fetch. Always return a fresh array.
	const visibleData = useMemo(() => {
		if (showPastMeetings) return [ ...data ];
		const now = Date.now();

		return data.filter((m) => !isMeetingOver(m, now));
	}, [ data, showPastMeetings, rooms ]);

	// Add button: in all-meetings mode require at least one room (else dropdown is empty).
	// In room-scoped mode the room is fixed via prop, so always enabled.
	const addDisabled = !isRoomScoped && rooms.length === 0;

	return (
		<LocalizationProvider dateAdapter={AdapterMoment} adapterLocale={momentLocale}>
			<Box sx={isRoomScoped ? { mt: 2 } : undefined}>
				<Typography variant="h6">{meetingsLabel()}</Typography>
				{!serverConfigured && (
					<Alert severity="warning" sx={{ mt: 1 }}>
						{inviteServerNotConfiguredLabel()}
					</Alert>
				)}
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1, mb: 1 }}>
					<Button variant="outlined" onClick={handleOpenAdd} disabled={addDisabled}>
						{addNewLabel()}
					</Button>
					<FormControlLabel
						control={<Switch checked={showPastMeetings} onChange={(e) => setShowPastMeetings(e.target.checked)} />}
						label={showPastMeetingsLabel()}
					/>
				</Box>
				<MaterialReactTable
					localization={localization}
					columns={columns}
					data={visibleData}
					state={{ isLoading }}
					initialState={{
						columnVisibility: { id: false },
						sorting: [ { id: 'startsAt', desc: true } ]
					}}
					muiTableBodyRowProps={({ row }) => ({
						onClick: () => handleOpenEdit(row.original)
					})}
				/>
			</Box>
			<Dialog open={open} onClose={handleClose} fullWidth maxWidth="md">
				<DialogTitle>{scheduleMeetingLabel()}</DialogTitle>
				<DialogContent>
					{!isRoomScoped && (
						<FormControl fullWidth margin="dense" required>
							<InputLabel id="meeting-room-label">{roomLabel()}</InputLabel>
							<Select
								labelId="meeting-room-label"
								label={roomLabel()}
								value={roomId === '' ? '' : String(roomId)}
								onChange={(e) => setRoomIdState(e.target.value === '' ? '' : Number(e.target.value))}
								disabled={id !== 0}
							>
								{rooms.map((r) => (
									<MenuItem key={r.id} value={String(r.id)}>{r.name}</MenuItem>
								))}
							</Select>
						</FormControl>
					)}
					<TextField
						autoFocus
						margin="dense"
						label={titleLabel()}
						required
						fullWidth
						value={title}
						onChange={(e) => setTitle(e.target.value)}
						slotProps={{ htmlInput: { maxLength: MAX_MEETING_TITLE_LENGTH } }}
					/>
					<TextField
						margin="dense"
						label={descLabel()}
						fullWidth
						multiline
						rows={2}
						value={description}
						onChange={(e) => setDescription(e.target.value)}
						slotProps={{ htmlInput: { maxLength: MAX_MEETING_DESCRIPTION_LENGTH } }}
					/>
					<Box sx={{ display: 'flex', gap: 2, mt: 1, flexWrap: 'wrap' }}>
						<DateTimePicker
							label={startsAtLabel()}
							value={startsAt}
							onChange={(v) => {
								setStartsAt(v);

								const end = endAfter(v, durationMinutes.current);

								if (end) setEndsAt(end);
							}}
							ampm={false}
							sx={{ flex: '1 1 240px' }}
						/>
						<DateTimePicker
							label={endsAtLabel()}
							value={endsAt}
							onChange={(v) => {
								setEndsAt(v);

								const minutes = meetingMinutes(startsAt, v);

								if (minutes !== undefined) durationMinutes.current = minutes;
							}}
							minDateTime={startsAt ?? undefined}
							ampm={false}
							sx={{ flex: '1 1 240px' }}
						/>
					</Box>
					{startsAt && endsAt && timezone !== browserTimezone() && (
						<Typography variant='caption' color='text.secondary' sx={{ display: 'block', mt: 0.5 }}>
							{localTimeHintLabel(
								browserTimezone(),
								moment(instantOf(startsAt, timezone)).format('YYYY-MM-DD HH:mm'),
								moment(instantOf(endsAt, timezone)).format('YYYY-MM-DD HH:mm')
							)}
						</Typography>
					)}
					<Box sx={{ display: 'flex', gap: 2, mt: 2, flexWrap: 'wrap' }}>
						<Autocomplete
							sx={{ flex: '1 1 240px' }}
							options={timezoneOptions}
							value={timezoneOptions.find((o) => o.value === timezone) ?? undefined}
							onChange={(_e, v) => { if (v) setTimezone(v.value); }}
							getOptionLabel={(o) => o.label}
							isOptionEqualToValue={(a, b) => a.value === b.value}
							disableClearable
							renderInput={(params) => <TextField {...params} label={timezoneLabel()} />}
						/>
						<FormControl sx={{ flex: '1 1 240px' }}>
							<InputLabel id="meeting-locale-label">{inviteLanguageLabel()}</InputLabel>
							<Select
								labelId="meeting-locale-label"
								label={inviteLanguageLabel()}
								value={locale}
								onChange={(e) => setLocale(e.target.value)}
							>
								{invitationLocales.map((language) => (
									<MenuItem key={language.file} value={language.file}>
										<LanguageName language={language} />
									</MenuItem>
								))}
							</Select>
						</FormControl>
					</Box>
					<Box sx={{ display: 'flex', gap: 2, mt: 2, flexWrap: 'wrap' }}>
						<FormControl sx={{ flex: '2 1 200px' }}>
							<InputLabel id="meeting-repeat-label">{repeatsLabel()}</InputLabel>
							<Select
								labelId="meeting-repeat-label"
								label={repeatsLabel()}
								value={repeatMode}
								onChange={(e) => setRepeatMode(e.target.value as RepeatMode)}
							>
								<MenuItem value="NEVER">{repeatNeverLabel()}</MenuItem>
								<MenuItem value="DAILY">{repeatDailyLabel()}</MenuItem>
								<MenuItem value="WEEKLY">{repeatWeeklyLabel()}</MenuItem>
								<MenuItem value="MONTHLY">{repeatMonthlyLabel()}</MenuItem>
							</Select>
						</FormControl>
						<TextField
							label={repeatIntervalLabel()}
							type="number"
							value={repeatInterval}
							onChange={(e) => setRepeatInterval(repeatValue(parseInt(e.target.value, 10), MAX_REPEAT_INTERVAL))}
							slotProps={{ htmlInput: { min: 1, max: MAX_REPEAT_INTERVAL } }}
							disabled={repeatMode === 'NEVER'}
							sx={{ flex: '1 1 120px', minWidth: 120 }}
						/>
						<TextField
							label={repeatCountLabel()}
							type="number"
							value={repeatCount}
							onChange={(e) => setRepeatCount(repeatValue(parseInt(e.target.value, 10), MAX_REPEAT_COUNT))}
							slotProps={{ htmlInput: { min: 1, max: MAX_REPEAT_COUNT } }}
							disabled={repeatMode === 'NEVER'}
							sx={{ flex: '1 1 160px', minWidth: 140 }}
						/>
					</Box>
					<Box sx={{ mt: 3 }}>
						<Typography variant="subtitle2" gutterBottom>{attendeesLabel()}</Typography>
						<Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
							<TextField
								label={userEmailLabel()}
								sx={{ flex: 1 }}
								value={resolveEmail}
								onChange={(e) => { setResolveEmail(e.target.value); setResolveError(null); }}
								error={resolveError !== null}
								helperText={resolveError ?? ''}
							/>
							<Button
								variant="outlined"
								onClick={handleResolveAndAdd}
								disabled={isResolving || !resolveEmail.trim()}
							>
								{selectButtonLabel()}
							</Button>
						</Box>
						<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1 }}>
							<Autocomplete
								sx={{ flex: 1 }}
								options={users}
								getOptionLabel={(o) => `${o.name || o.email} <${o.email}>`}
								value={typeof attendeeInput === 'object' ? attendeeInput : null}
								onChange={(_e, v) => setAttendeeInput(v)}
								renderInput={(params) => <TextField {...params} label={addAttendeeLabel()} />}
							/>
							<Button variant="contained" onClick={handleAddAttendee} disabled={!attendeeInput || typeof attendeeInput === 'string'}>+</Button>
						</Box>
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, mt: 1 }}>
							{attendees.map((a) => {
								const exceptions = a.id
									? occurrenceRsvps
										.filter((r) => Number(r.meetingAttendeeId) === Number(a.id))
										.sort((r1, r2) => Number(r1.recurrenceId) - Number(r2.recurrenceId))
									: [];
								// UX derivation: if the attendee never sent a series-level REPLY but has
								// responded to every occurrence with the same partstat, show that as the
								// effective main status. Keeps admin in sync with reality when users RSVP
								// per-occurrence in Google Calendar web (each accept = RECURRENCE-ID REPLY).
								const expectedOccurrences = repeatMode === 'NEVER' ? 0 : repeatCount;
								let effectivePartstat = a.partstat;

								if ((a.partstat == null || a.partstat === 'NEEDS-ACTION')
									&& expectedOccurrences > 0
									&& exceptions.length >= expectedOccurrences) {
									const set = new Set(exceptions.map((e) => e.partstat ?? 'NEEDS-ACTION'));

									if (set.size === 1) {
										const [ only ] = Array.from(set);

										if (only !== 'NEEDS-ACTION') effectivePartstat = only as MeetingPartstat;
									}
								}

								return (
									<Box key={a.email} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
										<Chip
											label={`${a.name ?? a.email} - ${partstatLabel(effectivePartstat)}`}
											color={partstatColor(effectivePartstat)}
											onDelete={() => handleRemoveAttendee(a.email)}
										/>
										{exceptions.map((ex) => (
											<Chip
												key={ex.id}
												size="small"
												variant="outlined"
												label={`${moment(Number(ex.recurrenceId)).format('YYYY-MM-DD')}: ${partstatLabel(ex.partstat)}`}
												color={partstatColor(ex.partstat)}
											/>
										))}
									</Box>
								);
							})}
						</Box>
					</Box>
				</DialogContent>
				<DialogActions>
					{(() => {
						// In room-scoped mode the room is fixed by the parent — always editable.
						// In all-meetings mode, require the chosen roomId to be in the loaded rooms list
						// (the API may serialize bigint ids as strings, which would break strict equality
						// against the numeric roomId we hold in state — coerce both sides with Number).
						const canEdit = isRoomScoped || (roomId !== '' && rooms.some((r) => Number(r.id) === Number(roomId)));

						return <>
							{id !== 0 && (
								<Button onClick={handleDelete} color="warning" disabled={!canEdit}>
									{deleteLabel()}
								</Button>
							)}
							<Button onClick={handleClose}>{cancelLabel()}</Button>
							<Button
								onClick={handleSave}
								disabled={!canEdit || !title || !startsAt || !endsAt || !roomId || !endsAt.isAfter(startsAt)}
							>
								{applyLabel()}
							</Button>
						</>;
					})()}
				</DialogActions>
			</Dialog>
		</LocalizationProvider>
	);
};

export default MeetingsTable;
