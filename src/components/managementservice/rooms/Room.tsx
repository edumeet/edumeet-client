import { SyntheticEvent, useEffect, useMemo, useState } from 'react';
// eslint-disable-next-line camelcase
import { MaterialReactTable, type MRT_ColumnDef, type MRT_FilterFn } from 'material-react-table';
import { useMRTLocalization } from '../../../utils/mrtLocalization';
import { Button, Dialog, DialogTitle, DialogContent, DialogContentText, TextField, DialogActions, FormControlLabel, Checkbox, Autocomplete, Tooltip } from '@mui/material';
import React from 'react';
import { GroupRoles, Roles, Room, RoomOwners, Tenant, User } from '../../../utils/types';
import { useAppDispatch } from '../../../store/hooks';
import { createRoomWithParams, deleteData, getData, patchData } from '../../../store/actions/managementActions';
import RoomOwnerTable from './RoomOwner';
import RoomUserRoleTable from './roomUserRole';
import MeetingsTable from '../meetings/Meetings';
import AttendanceSwitch from '../../attendance/AttendanceSwitch';
import AttendanceLists from '../../attendance/AttendanceLists';
import { addNewLabel, applyLabel, attendanceRoomSettingLabel, breakoutsEnabledLabel, cancelLabel, chatEnabledLabel, createdAtLabel, endToEndEncryptionLabel, endToEndEncryptionTooltipLabel, meetingsOnlyLabel, meetingsOnlyTooltipLabel, creatorIdLabel, defaultRoleLabel, deleteLabel, descLabel, filesharingEnabledLabel, genericItemDescLabel, groupRolesLabel, hiddenEmailLabel, localRecordingEnabledLabel, lockRoomLabel, logoLabel, manageItemLabel, maxActiveVideosLabel, nameLabel, noLabel, ownersLabel, raiseHandEnabledLabel, reactionsEnabledLabel, roomBgLabel, roomLockedLabel, tenantLabel, undefinedLabel, updatedAtLabel, yesLabel } from '../../translated/translatedComponents';

export interface RoomProp {
	roomId: number;
}

// eslint-disable-next-line camelcase
const yesNoFilter: MRT_FilterFn<Room> = (row, id, filterValue) => String(Boolean(row.getValue(id))) === filterValue;

const RoomTable = () => {
	const dispatch = useAppDispatch();
	const localization = useMRTLocalization();

	type TenantOptionTypes = Array<Tenant>

	const [ tenants, setTenants ] = useState<TenantOptionTypes>([ { 'id': 0, 'name': '', 'description': '' } ]);

	type RoleTypes = Array<Roles>

	const [ roles, setRoles ] = useState<RoleTypes>([ { 'description': 'Test', 'id': 1, 'name': 'Test', 'tenantId': 1, 'permissions': [] } ]);

	const getTenantName = (id: string): string => {
		const t = tenants.find((type) => type.id == parseInt(id));

		if (t && t.name) {
			return t.name;
		} else {
			return `${tenantLabel()} - ${undefinedLabel()}`;
		}
	};

	const getRoleName = (id: string): string => {
		const t = roles.find((type) => type.id == parseInt(id));

		if (t && t.name) {
			return t.name;
		} else {
			return '-';
		}
	};

	type UserTypes = Array<User>

	const [ users, setUsers ] = useState<UserTypes>([ {
		'id': 0,
		'ssoId': '',
		'tenantId': 0,
		'email': '',
		'name': '',
		'avatar': '',
		'roles': [],
		'tenantAdmin': false,
		'tenantOwner': false
	} ]);

	const getUserEmail = (id: number): string => {
		const t = users.find((type) => type.id == id);

		if (t && t.email) {
			return t.email;
		} else {
			return `${id} - ${hiddenEmailLabel()}`;
		}
	};

	// should be memoized or stable
	// eslint-disable-next-line camelcase
	const columns = useMemo<MRT_ColumnDef<Room>[]>(
		() => [

			{
				accessorKey: 'id',
				header: '#'
			},
			{
				accessorKey: 'name',
				header: nameLabel()
			},
			{
				accessorKey: 'description',
				header: descLabel()
			},
			{
				accessorKey: 'createdAt',
				header: createdAtLabel(),
				Cell: ({ cell }) => new Date(parseInt(cell.getValue<string>())).toLocaleString()
			},
			{
				accessorKey: 'updatedAt',
				header: updatedAtLabel(),
				Cell: ({ cell }) => new Date(parseInt(cell.getValue<string>())).toLocaleString()
			},
			{
				accessorKey: 'creatorId',
				header: creatorIdLabel()
			},
			{
				// the row shows the role name, so filtering/sorting/search must
				// use the name too, not the raw defaultRoleId
				id: 'defaultRoleId',
				accessorFn: (row) => getRoleName(String(row.defaultRoleId ?? '')),
				header: defaultRoleLabel()

			},
			{
				// the row shows the tenant name, so filtering/sorting/search must
				// use the name too, not the raw tenantId
				id: 'tenantId',
				accessorFn: (row) => getTenantName(String(row.tenantId ?? '')),
				header: tenantLabel()
			},
			{
				accessorKey: 'logo',
				header: logoLabel()
			},
			{
				accessorKey: 'background',
				header: roomBgLabel()
			},
			{
				accessorKey: 'maxActiveVideos',
				header: maxActiveVideosLabel(),
			},
			{
				accessorKey: 'locked',
				header: roomLockedLabel(),
				Cell: ({ cell }) =>
					(cell.getValue() ? yesLabel() : noLabel()),
				filterFn: yesNoFilter,
				filterVariant: 'checkbox'
			},
			{
				accessorKey: 'chatEnabled',
				header: chatEnabledLabel(),
				Cell: ({ cell }) =>
					(cell.getValue() ? yesLabel() : noLabel()),
				filterFn: yesNoFilter,
				filterVariant: 'checkbox'
			},
			{
				accessorKey: 'raiseHandEnabled',
				header: raiseHandEnabledLabel(),
				Cell: ({ cell }) =>
					(cell.getValue() ? yesLabel() : noLabel()),
				filterFn: yesNoFilter,
				filterVariant: 'checkbox'
			},
			{
				accessorKey: 'reactionsEnabled',
				header: reactionsEnabledLabel(),
				Cell: ({ cell }) =>
					(cell.getValue() ? yesLabel() : noLabel()),
				filterFn: yesNoFilter,
				filterVariant: 'checkbox'
			},
			{
				accessorKey: 'filesharingEnabled',
				header: filesharingEnabledLabel(),
				Cell: ({ cell }) =>
					(cell.getValue() ? yesLabel() : noLabel()),
				filterFn: yesNoFilter,
				filterVariant: 'checkbox'
			},
			{
				accessorKey: 'localRecordingEnabled',
				header: localRecordingEnabledLabel(),
				Cell: ({ cell }) =>
					(cell.getValue() ? yesLabel() : noLabel()),
				filterFn: yesNoFilter,
				filterVariant: 'checkbox'
				
			},

			{
				// filtering/search must see the rendered list, not the raw objects
				id: 'owners',
				accessorFn: (row) => (row.owners ?? []).map((single: RoomOwners) => getUserEmail(single.userId)).join(', '),
				header: ownersLabel(),
			},
			{
				id: 'groupRoles',
				accessorFn: (row) => (row.groupRoles as unknown as GroupRoles[] ?? []).map((single: GroupRoles) => single.role.description).join(', '),
				header: groupRolesLabel(),
			},
			{
				accessorKey: 'breakoutsEnabled',
				header: breakoutsEnabledLabel(),
				Cell: ({ cell }) =>
					(cell.getValue() ? yesLabel() : noLabel()),
				filterFn: yesNoFilter,
				filterVariant: 'checkbox'
			},
			{
				accessorKey: 'endToEndEncryption',
				header: endToEndEncryptionLabel(),
				Cell: ({ cell }) =>
					(cell.getValue() ? yesLabel() : noLabel()),
				filterFn: yesNoFilter,
				filterVariant: 'checkbox'
			},
			{
				accessorKey: 'meetingsOnly',
				header: meetingsOnlyLabel(),
				Cell: ({ cell }) =>
					(cell.getValue() ? yesLabel() : noLabel()),
				filterFn: yesNoFilter,
				filterVariant: 'checkbox'
			},
			{
				accessorKey: 'attendanceEnabled',
				header: attendanceRoomSettingLabel(),
				Cell: ({ cell }) =>
					(cell.getValue() ? yesLabel() : noLabel()),
				filterFn: yesNoFilter,
				filterVariant: 'checkbox'
			},

		],
		[ tenants, roles, users ],
	);

	const [ data, setData ] = useState([]);

	// MRT caches accessorFn results per row and only rebuilds its rows when the
	// data array identity changes. The rows and the lookups above are fetched
	// concurrently, so hand it a fresh array when a lookup resolves after the
	// rows, otherwise the resolved names stay stuck on their placeholder.
	const tableData = useMemo(() => [ ...(data ?? []) ], [ data, tenants, roles, users ]);
	const [ isLoading, setIsLoading ] = useState(false);
	const [ id, setId ] = useState(0);
	const [ name, setName ] = useState('');
	const [ nameDisabled, setNameDisabled ] = useState(false);
	const [ description, setDescription ] = useState('');
	const [ tenantId, setTenantId ] = useState(0);
	const [ defaultRoleId, setDefaultRoletId ] = useState(0);

	const [ breakoutsEnabled, setBreakoutsEnabled ] = useState(false);

	const [ logo, setLogo ] = useState('');
	const [ background, setBackground ] = useState('');
	const [ maxActiveVideos, setMaxActiveVideos ] = useState(0);
	const [ locked, setLocked ] = useState(false);
	const [ chatEnabled, setChatEnabled ] = useState(false);
	const [ endToEndEncryption, setEndToEndEncryption ] = useState(false);
	// Tenant defaults, used to tell when E2EE is locked (mandated) for the selected tenant.
	const [ defaults, setDefaults ] = useState<Array<{ tenantId: number | string; endToEndEncryption?: boolean; endToEndEncryptionLock?: boolean }>>([]);
	const [ raiseHandEnabled, setRaiseHandEnabled ] = useState(false);
	const [ reactionsEnabled, setReactionsEnabled ] = useState(false);
	const [ filesharingEnabled, setFilesharingEnabled ] = useState(false);
	const [ localRecordingEnabled, setLocalRecordingEnabled ] = useState(false);
	const [ meetingsOnly, setMeetingsOnly ] = useState(false);
	const [ attendanceEnabled, setAttendanceEnabled ] = useState(false);

	const [ tenantIdOption, setTenantIdOption ] = useState<Tenant | undefined>();
	
	const [ defaultRoleIdOption, setDefaultRoleIdOption ] = useState<Roles | undefined>();

	const [ cantPatch ] = useState(false);
	const [ cantDelete ] = useState(false);

	// Gates the room-bound Meetings table the same way the left-menu Meetings entry is
	// gated (Management.tsx): a meeting only exists to drive an email invite, so it's
	// pointless when the tenant has no enabled invite config. Any authenticated user can
	// READ tenantInviteConfigs (find/get are open, scoped to the user's own tenant by the
	// query resolver; only writes are admin-gated), so this resolves correctly for room
	// owners too. Default hidden so a disabled tenant never flashes the table.
	const [ invitesEnabled, setInvitesEnabled ] = useState(false);

	async function fetchProduct() {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('users')).then((tdata: any) => {
			if (tdata != undefined) {
				setUsers(tdata.data);
			}
			setIsLoading(false);

		});

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('tenants')).then((tdata: any) => {
			if (tdata != undefined) {
				setTenants(tdata.data);
			}
			setIsLoading(false);
    
		});

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('roles')).then((tdata: any) => {
			if (tdata != undefined) {
				setRoles(tdata.data);
			}
			setIsLoading(false);
    
		});

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('rooms')).then((tdata: any) => {
			if (tdata != undefined) {
				setData(tdata.data);
			}
			setIsLoading(false);

		});

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('defaults')).then((tdata: any) => {
			if (tdata != undefined) {
				setDefaults(tdata.data);
			}
		});

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('tenantInviteConfigs')).then((tdata: any) => {
			const list = tdata?.data;

			setInvitesEnabled(Array.isArray(list) && list.some((c: { enabled?: boolean }) => c.enabled));
		})
			.catch(() => setInvitesEnabled(false));

		setIsLoading(false);

	}

	useEffect(() => {
		// By moving this function inside the effect, we can clearly see the values it uses.
		setIsLoading(true);
		fetchProduct();
	}, []);

	const [ open, setOpen ] = React.useState(false);

	const handleClickOpen = () => {
		setId(0);
		setNameDisabled(false);
		setName('');
		setDescription('');

		// tenant selectable on add
		if (tenants.length > 0) {
			// always align with what Autocomplete shows: first tenant
			const firstTenant = tenants[0];
			const firstTenantId = Number(firstTenant.id);

			setTenantId(firstTenantId);
			setTenantIdOption(firstTenant);
		} else {
			setTenantId(0);
			setTenantIdOption(undefined);
		}

		setDefaultRoletId(0);
		setDefaultRoleIdOption(undefined);
		setLogo('');
		setBackground('');
		setMaxActiveVideos(12);
		setLocked(true);
		setChatEnabled(true);
		setRaiseHandEnabled(true);
		setReactionsEnabled(true);
		setFilesharingEnabled(true);
		setLocalRecordingEnabled(true);
		setBreakoutsEnabled(true);
		setEndToEndEncryption(false); // E2EE off by default for new rooms
		setMeetingsOnly(false);
		setAttendanceEnabled(false);

		setOpen(true);
	};

	const handleClickOpenNoreset = () => {
		setNameDisabled(true);
		setOpen(true);
	};

	const handleNameChange = (event: { target: { value: React.SetStateAction<string>; }; }) => {
		setName(event.target.value);
	};
	const handleDescriptionChange = (event: { target: { value: React.SetStateAction<string>; }; }) => {
		setDescription(event.target.value);
	};

	const handleTenantIdChange = (event: SyntheticEvent<Element, Event>, newValue: Tenant) => {
		if (newValue) {
			if (typeof newValue.id != 'number') {
				setTenantId(parseInt(newValue.id as unknown as string));
			} else {
				setTenantId(newValue.id);
			}
			setTenantIdOption(newValue);
		}
	};

	const handleDefaultRoleIdChange = (event: SyntheticEvent<Element, Event>, newValue: Roles) => {
		if (newValue) {
			if (typeof newValue.id != 'number') {
				setDefaultRoletId(parseInt(newValue.id));
			} else {
				setDefaultRoletId(newValue.id);
			}
			setDefaultRoleIdOption(newValue);
		}
	};

	const handleLogoChange = (event: { target: { value: React.SetStateAction<string>; }; }) => {
		setLogo(event.target.value);
	};
	const handleBackgroundChange = (event: { target: { value: React.SetStateAction<string>; }; }) => {
		setBackground(event.target.value);
	};
	const handleMaxActiveVideosChange = (event: { target: { value: string; }; }) => {
		setMaxActiveVideos(parseInt(event.target.value));
	};
	const handleLockedChange = (event: { target: { checked: React.SetStateAction<boolean>; }; }) => {
		setLocked(event.target.checked);
	};
	const handleChatEnabledChange = (event: { target: { checked: React.SetStateAction<boolean>; }; }) => {
		setChatEnabled(event.target.checked);
	};
	const handleEndToEndEncryptionChange = (event: { target: { checked: React.SetStateAction<boolean>; }; }) => {
		setEndToEndEncryption(event.target.checked);
	};
	const handleMeetingsOnlyChange = (event: { target: { checked: React.SetStateAction<boolean>; }; }) => {
		setMeetingsOnly(event.target.checked);
	};
	// When the selected tenant's default has E2EE locked, the room server forces the tenant value and
	// ignores any per-room value, so the per-room toggle is disabled (mandated) for everyone — a
	// super-admin changes the policy via the tenant default. (String compare: tenantId may be a bigint string.)
	const tenantE2eeDefault = defaults.find((d) => String(d.tenantId) === String(tenantId));
	const e2eeLocked = Boolean(tenantE2eeDefault?.endToEndEncryptionLock);
	const e2eeForcedValue = Boolean(tenantE2eeDefault?.endToEndEncryption);
	const handleRaiseHandEnabledChange = (event: { target: { checked: React.SetStateAction<boolean>; }; }) => {
		setRaiseHandEnabled(event.target.checked);
	};
	const handleReactionsEnabledChange = (event: { target: { checked: React.SetStateAction<boolean>; }; }) => {
		setReactionsEnabled(event.target.checked);
	};
	const handleFilesharingEnabledChange = (event: { target: { checked: React.SetStateAction<boolean>; }; }) => {
		setFilesharingEnabled(event.target.checked);
	};
	const handleLocalRecordingEnabledChange = (event: { target: { checked: React.SetStateAction<boolean>; }; }) => {
		setLocalRecordingEnabled(event.target.checked);
	};
	const handleBreakoutsEnabledChange = (event: { target: { checked: React.SetStateAction<boolean>; }; }) => {
		setBreakoutsEnabled(event.target.checked);
	};
	const handleClose = () => {
		setOpen(false);
	};

	const delTenant = async () => {

		// add new data / mod data / error
		// eslint-disable-next-line no-alert
		if (id != 0 && confirm('Are you sure?')) {
			dispatch(deleteData(id, 'rooms')).then(() => {
				fetchProduct();
				setOpen(false);
			});
		}
	};

	const addTenant = async () => {

		// add new data / mod data / error
		if (name != '' && id == 0) {
			dispatch(createRoomWithParams({ 
				tenantId: tenantId,
				name: name,
				description: description,
				logo: logo,
				background: background,
				maxActiveVideos: maxActiveVideos,
				locked: locked,
				chatEnabled: chatEnabled,
				raiseHandEnabled: raiseHandEnabled,
				reactionsEnabled: reactionsEnabled,
				filesharingEnabled: filesharingEnabled,
				localRecordingEnabled: localRecordingEnabled,
				breakoutsEnabled: breakoutsEnabled,
				endToEndEncryption: endToEndEncryption,
				meetingsOnly: meetingsOnly,
				attendanceEnabled: attendanceEnabled
			})).then(() => {
				fetchProduct();
				setOpen(false);
			});

		} else if (name != '' && id != 0) {
			const obj : Room= {
				// tenantId: tenantId,
				description: description,
				logo: logo,
				background: background,
				maxActiveVideos: maxActiveVideos,
				locked: locked,
				chatEnabled: chatEnabled,
				raiseHandEnabled: raiseHandEnabled,
				reactionsEnabled: reactionsEnabled,
				filesharingEnabled: filesharingEnabled,
				localRecordingEnabled: localRecordingEnabled,
				breakoutsEnabled: breakoutsEnabled,
				endToEndEncryption: endToEndEncryption,
				meetingsOnly: meetingsOnly,
				attendanceEnabled: attendanceEnabled,
			};
			
			if (defaultRoleId) {
				obj.defaultRoleId=defaultRoleId;
			}
			dispatch(patchData(id, obj, 'rooms')).then(() => {
				fetchProduct();
				setOpen(false);
			});
		}

	};

	return <>
		<div>
			<Button variant="outlined" onClick={() => handleClickOpen()}>
				{addNewLabel()}
			</Button>
			<hr/>
			<Dialog open={open} onClose={handleClose}>
				<DialogTitle>{manageItemLabel()}</DialogTitle>
				<DialogContent>
					<DialogContentText>
						{genericItemDescLabel()}
					</DialogContentText>
					<input type="hidden" name="id" value={id} />
					{tenants.length > 1 && (
						<Autocomplete
							options={tenants}
							getOptionLabel={(option) => option.name}
							fullWidth
							disableClearable
							onChange={handleTenantIdChange}
							value={tenantIdOption}
							readOnly={id !== 0} // tenant not changeable on edit
							sx={{ marginTop: '8px' }}
							renderInput={(params) => <TextField {...params} label={tenantLabel()} />}
						/>
					)}
					<TextField
						autoFocus
						margin="dense"
						id="name"
						label={nameLabel()}
						type="text"
						required
						fullWidth
						onChange={handleNameChange}
						value={name}
						disabled={nameDisabled}
					/>
					<TextField
						margin="dense"
						id="description"
						label={descLabel()}
						type="text"
						required
						fullWidth
						onChange={handleDescriptionChange}
						value={description}
					/>
					<Autocomplete
						options={roles}
						getOptionLabel={(option) => option.name}
						fullWidth
						disableClearable
						onChange={handleDefaultRoleIdChange}
						value={defaultRoleIdOption}
						sx={{ marginTop: '8px' }}
						renderInput={(params) => <TextField {...params} label={defaultRoleLabel()} />}
					/>
					<TextField
						margin="dense"
						id="logo"
						label={logoLabel()}
						type="text"
						required
						fullWidth
						onChange={handleLogoChange}
						value={logo}
					/>
					<TextField
						margin="dense"
						id="background"
						label={roomBgLabel()}
						type="text"
						required
						fullWidth
						onChange={handleBackgroundChange}
						value={background}
					/>
					<TextField
						margin="dense"
						id="maxActiveVideos"
						label={maxActiveVideosLabel()}
						type="number"
						required
						fullWidth
						onChange={handleMaxActiveVideosChange}
						value={maxActiveVideos}
					/>
					<FormControlLabel control={<Checkbox checked={locked} onChange={handleLockedChange} />} label={lockRoomLabel()} />
					<FormControlLabel control={<Checkbox checked={chatEnabled} onChange={handleChatEnabledChange} />} label={chatEnabledLabel()} />
					<FormControlLabel control={<Checkbox checked={raiseHandEnabled} onChange={handleRaiseHandEnabledChange} />} label={raiseHandEnabledLabel()} />
					<FormControlLabel control={<Checkbox checked={reactionsEnabled} onChange={handleReactionsEnabledChange} />} label={reactionsEnabledLabel()} />
					<FormControlLabel control={<Checkbox checked={filesharingEnabled} onChange={handleFilesharingEnabledChange} />} label={filesharingEnabledLabel()} />
					<FormControlLabel control={<Checkbox checked={localRecordingEnabled} onChange={handleLocalRecordingEnabledChange} />} label={localRecordingEnabledLabel()} />
					<FormControlLabel control={<Checkbox checked={breakoutsEnabled} onChange={handleBreakoutsEnabledChange} />} label={breakoutsEnabledLabel()} />
					{ e2eeLocked ?
						<Tooltip title={endToEndEncryptionTooltipLabel()}>
							<FormControlLabel control={<Checkbox checked={e2eeForcedValue} disabled />} label={endToEndEncryptionLabel()} />
						</Tooltip>
						:
						<FormControlLabel control={<Checkbox checked={endToEndEncryption} onChange={handleEndToEndEncryptionChange} />} label={endToEndEncryptionLabel()} />
					}
					<Tooltip title={meetingsOnlyTooltipLabel()}>
						<FormControlLabel control={<Checkbox checked={meetingsOnly} onChange={handleMeetingsOnlyChange} />} label={meetingsOnlyLabel()} />
					</Tooltip>
					<AttendanceSwitch tenantId={tenantId} checked={attendanceEnabled} onChange={setAttendanceEnabled} />
					
					{ id !=0 && <>
						<RoomOwnerTable roomId={id} />
						<RoomUserRoleTable roomId={id} />
						{invitesEnabled && <MeetingsTable roomId={id} tenantId={tenantId || undefined} />}
						<AttendanceLists roomId={id} roomName={name} enabled={attendanceEnabled} />
					</>}
					
				</DialogContent>
				<DialogActions>
					<Button onClick={delTenant} disabled={cantDelete} color='warning'>{deleteLabel()}</Button>
					<Button onClick={handleClose}>{cancelLabel()}</Button>
					<Button onClick={addTenant} disabled={cantPatch}>{applyLabel()}</Button>
				</DialogActions>
			</Dialog>
		</div>
		<MaterialReactTable localization={localization}
			muiTableBodyRowProps={({ row }) => ({
				onClick: () => {

					const r = row.getAllCells();
					const tid = r[0].getValue();
					const tname=r[1].getValue();
					const tdescription=r[2].getValue();
					const tdefaultroleId: unknown = row.original.defaultRoleId;
					const ttenantId: unknown = row.original.tenantId;
					const tlogo=r[8].getValue();
					const tbackground=r[9].getValue();
					const tmaxActiveVideos=r[10].getValue();
					const tlocked=r[11].getValue();
					const tchatEnabled=r[12].getValue();
					const traiseHandEnabled=r[13].getValue();
					const treactionsEnabled=r[14].getValue();
					const tfilesharingEnabled=r[15].getValue();
					const tlocalRecordingEnabled=r[16].getValue();
					
					const tbreakoutsEnabled=r[19].getValue();
					const tendToEndEncryption=r[20].getValue();
					const tmeetingsOnly=r[21].getValue();

					if (typeof tid === 'number') {
						setId(tid);
					} else if (typeof tid == 'string') {
						setId(parseInt(tid));
					}

					if (typeof tname === 'string') {
						setName(tname);
					} else {
						setName('');
					}
					if (typeof tdescription === 'string') {
						setDescription(tdescription);
					} else {
						setDescription('');
					}

					if (typeof tdefaultroleId === 'string') {
						const tdefaultrole = roles.find((x) => x.id == parseInt(tdefaultroleId));

						if (tdefaultrole) {
							setDefaultRoleIdOption(tdefaultrole);
						} else {
							setDefaultRoleIdOption(undefined);
						}
						setDefaultRoletId(parseInt(tdefaultroleId));
					} else if (typeof tdefaultroleId === 'number') {
						const tdefaultrole = roles.find((x) => x.id == tdefaultroleId);

						if (tdefaultrole) {
							setDefaultRoleIdOption(tdefaultrole);
						} else {
							setDefaultRoleIdOption(undefined);
						}
						setDefaultRoletId(tdefaultroleId);
					} else {
						setDefaultRoletId(0);
						setDefaultRoleIdOption(undefined);
					}
					if (typeof ttenantId === 'string') {

						const parsedTenantId = parseInt(ttenantId);
						const ttenant = tenants.find((x) => x.id === parsedTenantId);

						if (ttenant) {
							setTenantIdOption(ttenant);
						}
						setTenantId(parsedTenantId);
					} else if (typeof ttenantId === 'number') {
						const ttenant = tenants.find((x) => x.id === ttenantId);

						if (ttenant) {
							setTenantIdOption(ttenant);
						}
						setTenantId(ttenantId);
					} else {
						setTenantId(0);
						setTenantIdOption(undefined);
					}

					if (typeof tlogo === 'string') {
						setLogo(tlogo);
					} else {
						setLogo('');
					}
					if (typeof tbackground === 'string') {
						setBackground(tbackground);
					} else {
						setBackground('');
					}
					if (typeof tmaxActiveVideos === 'number') {
						setMaxActiveVideos(tmaxActiveVideos);
					} else {
						setMaxActiveVideos(0);
					}

					setLocked(Boolean(tlocked));
					setChatEnabled(Boolean(tchatEnabled));
					setRaiseHandEnabled(Boolean(traiseHandEnabled));
					setReactionsEnabled(Boolean(treactionsEnabled));
					setFilesharingEnabled(Boolean(tfilesharingEnabled));
					setLocalRecordingEnabled(Boolean(tlocalRecordingEnabled));
					setBreakoutsEnabled(Boolean(tbreakoutsEnabled));
					setEndToEndEncryption(Boolean(tendToEndEncryption));
					setMeetingsOnly(Boolean(tmeetingsOnly));
					setAttendanceEnabled(Boolean(row.original.attendanceEnabled));

					handleClickOpenNoreset();

				}
			})}
			columns={columns}
			data={tableData} // fallback to array if data is undefined
			initialState={{
				columnVisibility: {
					updatedAt: false,
					creatorId: false,
					createdAt: false,
					ssoId: false,
					breakoutsEnabled: false,
					// tenantId: false,
					logo: false,
					background: false,
					maxActiveVideos: false,
					locked: false,
					chatEnabled: false,
					raiseHandEnabled: false,
					filesharingEnabled: false,
					localRecordingEnabled: false,
					reactionsEnabled: false,
					endToEndEncryption: false,
					meetingsOnly: false,
					attendanceEnabled: false,
				}
			}}
			state={{ isLoading }}
		/>
	</>;
};

export default RoomTable;
