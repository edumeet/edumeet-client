import Autocomplete from '@mui/material/Autocomplete';
import { SyntheticEvent, useEffect, useMemo, useState } from 'react';
// eslint-disable-next-line camelcase
import { MaterialReactTable, type MRT_ColumnDef } from 'material-react-table';
import { useMRTLocalization } from '../../../utils/mrtLocalization';
import { Button, Dialog, DialogTitle, DialogContent, DialogContentText, TextField, DialogActions, Grid, Checkbox, InputAdornment, Tooltip } from '@mui/material';
import React from 'react';
import { Roles, Tenant, TenantOptionTypes, RoleOptionTypes, DefaultOptionTypes, Default } from '../../../utils/types';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { createData, deleteData, getData, patchData } from '../../../store/actions/managementActions';
import { notificationsActions } from '../../../store/slices/notificationsSlice';
import { addNewLabel, applyLabel, breakoutRoomsServiceLabel, cancelLabel, chatServiceLabel, configurationLockLabel, defaultRoleIdLabel, deleteLabel, disableUnmanagedRoomsLabel, disableUnmanagedRoomsTooltipLabel, endToEndEncryptionLabel, endToEndEncryptionTooltipLabel, filesharingServiceLabel, genericItemDescLabel, liveNumberLimitLabel, localRecordingMgmtLabel, manageItemLabel, managerManagedRoomNumberLimitLabel, maxFileSizedLabel, meetingTimeLimitMgmtLabel, meetingTimeLimitMgmtTooltipLabel, nameCannotBeEmptyLabel, numberLimitLabel, raiseHandMgmtLabel, reactionsEnabledLabel, roomBackgroundURLLabel, roomLockedMgmtLabel, roomLockedTooltipLabel, roomLogoURLLabel, roomOptionStateLabel, roomTrackerLabel, tenantLabel, trackerHelperTextLabel, unmanagedLabel, userManagedRoomNumberLimitLabel } from '../../translated/translatedComponents';
import { managamentActions } from '../../../store/slices/managementSlice';
import { getTenantName } from '../../../utils/management';
import AttendanceDefaults from '../../attendance/AttendanceDefaults';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import LockIcon from '@mui/icons-material/Lock';

const DefaultTable = () => {
	const dispatch = useAppDispatch();
	const localization = useMRTLocalization();
	const tenants: TenantOptionTypes = useAppSelector((state) => state.management.tenants);
	const roles: RoleOptionTypes = useAppSelector((state) => state.management.roles);

	const { superAdmin } = useAppSelector((state) => state.management);

	// should be memoized or stable
	// eslint-disable-next-line camelcase
	const columns = useMemo<MRT_ColumnDef<Default>[]>(
		() => [

			{
				accessorKey: 'id',
				header: '#'
			},
			{
				// the row shows the tenant name, so filtering/sorting/search must
				// use the name too, not the raw tenantId
				id: 'tenantId',
				accessorFn: (row) => getTenantName(tenants, String(row.tenantId)),
				header: tenantLabel(),
			}
		],
		[ tenants ],
	);

	const [ data, setData ] = useState<DefaultOptionTypes>([]);

	// MRT caches accessorFn results per row and only rebuilds its rows when the
	// data array identity changes. The rows and the lookups above are fetched
	// concurrently, so hand it a fresh array when a lookup resolves after the
	// rows, otherwise the resolved names stay stuck on their placeholder.
	const tableData = useMemo(() => [ ...(data ?? []) ], [ data, tenants ]);
	const [ isLoading, setIsLoading ] = useState(false);
	const [ id, setId ] = useState(0);

	const [ numberLimit, setNumberLimit ] = useState(0);
	const [ liveNumberLimit, setLiveNumberLimit ] = useState(0);
	const [ userManagedRoomNumberLimit, setUserManagedRoomNumberLimit ] = useState(0);
	const [ managerManagedRoomNumberLimit, setManagerManagedRoomNumberLimit ] = useState(0);
	const [ disableUnmanaged, setDisableUnmanaged ] = useState(false);
	const [ disableUnmanagedLock, setDisableUnmanagedLock ] = useState(false);
	const [ endToEndEncryption, setEndToEndEncryption ] = useState<boolean | null>(null);
	const [ endToEndEncryptionLock, setEndToEndEncryptionLock ] = useState(false);
	const [ lockedUnmanaged, setLockUnmanaged ] = useState(false);
	const [ raiseHandEnabledUnmanaged, setRaiseHandEnabledUnmanaged ] = useState(false);
	const [ reactionsEnabledUnmanaged, setReactionsEnabledUnmanaged ] = useState(false);
	
	const [ localRecordingEnabledUnmanaged, setLocalRecordingEnabledUnmanaged ] = useState(false);
	const [ lockedLock, setLockLock ] = useState(false);
	const [ raiseHandEnabledLock, setRaiseHandEnabledLock ] = useState(false);
	const [ reactionsEnabledLock, setReactionsEnabledLock ] = useState(false);
	const [ localRecordingEnabledLock, setLocalRecordingEnabledLock ] = useState(false);
	const [ chatEnabledUnmanaged, setChatEnabledUnmanaged ] = useState(false);
	const [ breakoutsEnabledUnmanaged, setBreakoutsEnabledUnmanaged ] = useState(false);
	const [ filesharingEnabledUnmanaged, setFilesharingEnabledUnmanaged ] = useState(false);
	const [ chatEnabledLock, setChatEnabledLock ] = useState(false);
	const [ breakoutsEnabledLock, setBreakoutsEnabledLock ] = useState(false);
	const [ filesharingEnabledLock, setFilesharingEnabledLock ] = useState(false);
	const [ maxMeetingMinutesUnmanaged, setMaxMeetingMinutesUnmanaged ] = useState('');
	const [ maxMeetingMinutesLock, setMaxMeetingMinutesLock ] = useState(false);
	const [ attendanceDays, setAttendanceDays ] = useState<string | null>(null);
	const [ attendanceDaysLock, setAttendanceDaysLock ] = useState(false);
	const [ tracker, setTracker ] = useState('');
	const [ maxFileSize, setMaxFileSize ] = useState(0);
	const [ background, setBackground ] = useState('');
	const [ logo, setLogo ] = useState('');
	const [ defaultRoleId, setDefaultRoleId ] = useState<number|undefined>(0);
	// const [ tenantPermissionLimitRole, setTenantPermissionLimitRole ] = useState(0);
	
	const [ defaultRoleIdOption, setDefaultRoleIdOption ] = useState<Roles | undefined>();
	// const [ tenantPermissionLimitRoleOption, setTenantPermissionLimitRoleOption ] = useState<Roles | undefined>();

	const [ cantPatch ] = useState(false);
	const [ cantDelete, setCantDelete ] = useState(false);
	const [ tenantId, setTenantId ] = useState(0);

	const [ tenantIdOption, setTenantIdOption ] = useState<Tenant | undefined>();
	const [ tenantIdDisabled, setTenantIdDisabled ] = useState(false);
	// On add, create only persists tenantId, so every other field is disabled to
	// avoid tempting the user to fill values that won't be saved (mirrors the
	// roles dialog, which disables permissions on add for the same reason).
	const [ fieldsDisabled, setFieldsDisabled ] = useState(false);

	async function fetchProduct() {
		
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('tenants')).then((tdata: any) => {
			if (tdata != undefined) {
				dispatch(managamentActions.setTenants(tdata.data));
			}
			setIsLoading(false);
		});
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('roles')).then((tdata: any) => {
			if (tdata != undefined) {
				dispatch(managamentActions.setRoles(tdata.data));
			}
			setIsLoading(false);
		});

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('defaults')).then((tdata: any) => {
			if (tdata != undefined) {
				setData(tdata.data);
			}
			setIsLoading(false);
    
		});

	}

	useEffect(() => {
		// By moving this function inside the effect, we can clearly see the values it uses.
		setIsLoading(true);
		fetchProduct();
	}, []);

	const [ open, setOpen ] = React.useState(false);

	// ADD NEW
	const handleOpen = () => {
		setId(0);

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

		setTenantIdDisabled(false);
		setFieldsDisabled(true);
		setCantDelete(true);

		setNumberLimit(100);
		setLiveNumberLimit(1000);
		setUserManagedRoomNumberLimit(1000);
		setManagerManagedRoomNumberLimit(1000);
		setLockUnmanaged(false);
		setRaiseHandEnabledUnmanaged(false);
		setLocalRecordingEnabledUnmanaged(false);
		setLockLock(false);
		setRaiseHandEnabledLock(false);
		setLocalRecordingEnabledLock(false);
		setChatEnabledUnmanaged(false);
		setBreakoutsEnabledUnmanaged(false);
		setFilesharingEnabledUnmanaged(false);
		setChatEnabledLock(false);
		setBreakoutsEnabledLock(false);
		setFilesharingEnabledLock(false);
		setMaxMeetingMinutesUnmanaged('');
		setMaxMeetingMinutesLock(false);
		setAttendanceDays(null);
		setAttendanceDaysLock(false);
		setTracker('');
		setMaxFileSize(100);
		setBackground('');
		setLogo('');
		setDefaultRoleId(0);
		// setTenantPermissionLimitRole(0);

		setDefaultRoleIdOption(undefined);
		// setTenantPermissionLimitRoleOption(undefined);

		setOpen(true);
	};
	
	const handleClickOpenNoreset = () => {
		// get tenantId from clicked element; the tenant of existing defaults is fixed, the server
		// refuses to move them to another tenant
		setTenantIdDisabled(true);
		setFieldsDisabled(false);
		setCantDelete(false);
		setOpen(true);
	};

	const handleTenantIdChange = (event: SyntheticEvent<Element, Event>, newValue: Tenant) => {
		if (newValue) {
			if (typeof newValue.id != 'number') {
				setTenantId(parseInt(newValue.id));
			} else {
				setTenantId(newValue.id);
			}
			setTenantIdOption(newValue);
		}
	};

	const handleNumberLimit = (event: { target: { value: string; }; }) => {
		setNumberLimit(parseInt(event.target.value));
	};
	const handleLiveNumberLimit = (event: { target: { value: string; }; }) => {
		setLiveNumberLimit(parseInt(event.target.value));
	};
	const handleUserManagedRoomNumberLimit = (event: { target: { value: string; }; }) => {
		setUserManagedRoomNumberLimit(parseInt(event.target.value));
	};
	
	const handleManagerManagedRoomNumberLimit = (event: { target: { value: string; }; }) => {
		setManagerManagedRoomNumberLimit(parseInt(event.target.value));
	};

	const handleTracker = (event: { target: { value: string; }; }) => {
		setTracker(event.target.value);
	};
	
	const handlemaxFileSize = (event: { target: { value: string; }; }) => {
		setMaxFileSize(parseInt(event.target.value));
	};
	
	const handleBackgroundChange = (event: { target: { value: string; }; }) => {
		setBackground(event.target.value);
	};
	const handleLogoChange = (event: { target: { value: string; }; }) => {
		setLogo(event.target.value);
	};

	const handleDefaultRoleId = (event: SyntheticEvent<Element, Event>, newValue: Roles) => {
		if (newValue) {
			if (typeof newValue.id != 'number') {
				setDefaultRoleId(parseInt(newValue.id));
			} else {
				setDefaultRoleId(newValue.id);
			}
			
			// setDefaultRoleIdOption(newValue);
		}
	};

	/* const handleTenantPermissionLimitRole = (event: SyntheticEvent<Element, Event>, newValue: Roles) => {
		if (newValue) {
			if (typeof newValue.id != 'number') {
				setTenantPermissionLimitRole(parseInt(newValue.id));
			} else {
				setTenantPermissionLimitRole(newValue.id);
			}
			
			// setDefaultRoleIdOption(newValue);
		}
	}; */

	const handleClose = () => {
		setOpen(false);
	};

	const delTenant = async () => {

		// add new data / mod data / error
		// eslint-disable-next-line no-alert
		if (id != 0 && confirm('Are you sure?')) {
			dispatch(deleteData(id, 'defaults')).then(() => {
				fetchProduct();
				setOpen(false);
			});
		}
	};

	const addTenant = async () => {

		// add new data / mod data / error
		if (id === 0) {
			dispatch(createData({ 
				tenantId: tenantId
			}, 'defaults')).then(() => {
				fetchProduct();
				setOpen(false);
			});
		} else if (id != 0) {
			dispatch(patchData(id,
				{
					tenantId: tenantId,
					numberLimit: numberLimit,
					liveNumberLimit: liveNumberLimit,
					userManagedRoomNumberLimit: userManagedRoomNumberLimit,
					managerManagedRoomNumberLimit: managerManagedRoomNumberLimit,
					disableUnmanaged: disableUnmanaged,
					disableUnmanagedLock: disableUnmanagedLock,
					...(endToEndEncryption !== null && { endToEndEncryption }),
					endToEndEncryptionLock: endToEndEncryptionLock,
					lockedUnmanaged: lockedUnmanaged,
					raiseHandEnabledUnmanaged: raiseHandEnabledUnmanaged,
					reactionsEnabledUnmanaged: reactionsEnabledUnmanaged,
					localRecordingEnabledUnmanaged: localRecordingEnabledUnmanaged,
					lockedLock: lockedLock,
					raiseHandEnabledLock: raiseHandEnabledLock,
					reactionsEnabledLock: reactionsEnabledLock,
					localRecordingEnabledLock: localRecordingEnabledLock,
					chatEnabledUnmanaged: chatEnabledUnmanaged,
					breakoutsEnabledUnmanaged: breakoutsEnabledUnmanaged,
					filesharingEnabledUnmanaged: filesharingEnabledUnmanaged,
					chatEnabledLock: chatEnabledLock,
					breakoutsEnabledLock: breakoutsEnabledLock,
					filesharingEnabledLock: filesharingEnabledLock,
					maxMeetingMinutesUnmanaged: maxMeetingMinutesUnmanaged.trim() === '' ? null : Number(maxMeetingMinutesUnmanaged),
					maxMeetingMinutesLock: maxMeetingMinutesLock,
					attendanceDays: attendanceDays === null ? null : Number(attendanceDays),
					attendanceDaysLock: attendanceDaysLock,
					tracker: tracker,
					maxFileSize: maxFileSize,
					background: background,
					logo: logo,
					defaultRoleId: defaultRoleId,
					// tenantPermissionLimitRole: tenantPermissionLimitRole
				}, 'defaults')).then(() => {
				fetchProduct();
				setOpen(false);
			});
		} else {
			dispatch(notificationsActions.enqueueNotification({
				message: nameCannotBeEmptyLabel(),
				options: { variant: 'warning' }
			}));
		}

	};
	
	return <>
		<div>
			
			<Button variant="outlined" onClick={() => handleOpen()}>
				{addNewLabel()}
			</Button>
			<hr />
			<Dialog open={open} onClose={handleClose}>
				<DialogTitle>{manageItemLabel()}</DialogTitle>
				<DialogContent>
					<DialogContentText>
						{genericItemDescLabel()}
					</DialogContentText>
					<input type="hidden" name="id" value={id} />
					<Grid container spacing={1}>
						<Grid size={12}>
							<Autocomplete
								options={tenants}
								getOptionLabel={(option) => option.name}
								fullWidth
								disableClearable
								id="combo-box-demo"
								readOnly={tenantIdDisabled}
								onChange={handleTenantIdChange}
								value={tenantIdOption}
								sx={{ marginTop: '8px' }}
								renderInput={(params) => <TextField {...params} label={tenantLabel()} />}
							/>
						</Grid>
						<Grid size={12}>
							<TextField
								required
								autoFocus
								margin="dense"
								id="numberLimit"
								label={numberLimitLabel()}
								type="number"
								fullWidth
								disabled={!superAdmin || fieldsDisabled}
								onChange={handleNumberLimit}
								value={numberLimit}
							/>
						</Grid>
						<Grid size={0} 
							sx={{ 
								visibility: 'hidden', 
								display: 'none' 
							}}>
							<TextField
								required
								margin="dense"
								id="liveNumberLimit"
								label={liveNumberLimitLabel()}
								type="number"
								fullWidth
								disabled={fieldsDisabled}
								onChange={handleLiveNumberLimit}
								value={liveNumberLimit}
							/>
						</Grid>
						<Grid size={12}>
							<TextField
								required
								margin="dense"
								id="numberLimit"
								label={userManagedRoomNumberLimitLabel()}
								type="number"
								fullWidth
								disabled={fieldsDisabled}
								onChange={handleUserManagedRoomNumberLimit}
								value={userManagedRoomNumberLimit}
							/>
						</Grid>
						
						<Grid size={12}>
							<TextField
								required
								margin="dense"
								id="managerManagedRoomNumberLimit"
								label={managerManagedRoomNumberLimitLabel()}
								type="number"
								fullWidth
								disabled={!superAdmin || fieldsDisabled}
								onChange={handleManagerManagedRoomNumberLimit}
								value={managerManagedRoomNumberLimit}
							/>
						</Grid>

						<table
							style={{
								borderCollapse: 'collapse',
								textAlign: 'center',
								// margin: '20px auto',
								// border: '1px solid #000000ff',
								width: '100%'

							}}
						>
							<thead>
								<tr>
									<th>{roomOptionStateLabel()}</th>
									<th>{unmanagedLabel()}</th>
									<th>{configurationLockLabel()}</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td><Tooltip title={disableUnmanagedRoomsTooltipLabel()} placement="right"><span>{disableUnmanagedRoomsLabel()}</span></Tooltip></td>
									<td><Checkbox disabled={(disableUnmanagedLock && !superAdmin) || fieldsDisabled} checked={disableUnmanaged} onClick={() => setDisableUnmanaged(Boolean(!disableUnmanaged))} /></td>
									<td><Checkbox disabled={!superAdmin || fieldsDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={disableUnmanagedLock} onClick={() => setDisableUnmanagedLock(Boolean(!disableUnmanagedLock))} /></td>
								</tr>
								<tr>
									<td><Tooltip title={endToEndEncryptionTooltipLabel()} placement="right"><span>{endToEndEncryptionLabel()}</span></Tooltip></td>
									<td><Checkbox disabled={(endToEndEncryptionLock && !superAdmin) || fieldsDisabled} checked={Boolean(endToEndEncryption)} onClick={() => setEndToEndEncryption(Boolean(!endToEndEncryption))} /></td>
									<td><Checkbox disabled={!superAdmin || fieldsDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={endToEndEncryptionLock} onClick={() => setEndToEndEncryptionLock(Boolean(!endToEndEncryptionLock))} /></td>
								</tr>
								<tr>
									<td><Tooltip title={roomLockedTooltipLabel()} placement="right"><span>{roomLockedMgmtLabel()}</span></Tooltip></td>
									<td><Checkbox disabled={(lockedLock && !superAdmin) || fieldsDisabled} checked={lockedUnmanaged} onClick={() => setLockUnmanaged(Boolean(!lockedUnmanaged))} /></td>
									<td><Checkbox disabled={!superAdmin || fieldsDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={lockedLock} onClick={() => setLockLock(Boolean(!lockedLock))} /></td>
								</tr>
								<tr>
									<td>{raiseHandMgmtLabel()}</td>
									<td><Checkbox disabled={(raiseHandEnabledLock && !superAdmin) || fieldsDisabled} checked={raiseHandEnabledUnmanaged} onClick={() => setRaiseHandEnabledUnmanaged(Boolean(!raiseHandEnabledUnmanaged))}/></td>
									<td><Checkbox disabled={!superAdmin || fieldsDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={raiseHandEnabledLock} onClick={() => setRaiseHandEnabledLock(Boolean(!raiseHandEnabledLock))}/></td>
								</tr>
								<tr>
									<td>{reactionsEnabledLabel()}</td>
									<td><Checkbox disabled={(reactionsEnabledLock && !superAdmin) || fieldsDisabled} checked={reactionsEnabledUnmanaged} onClick={() => setReactionsEnabledUnmanaged(Boolean(!reactionsEnabledUnmanaged))}/></td>
									<td><Checkbox disabled={!superAdmin || fieldsDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={reactionsEnabledLock} onClick={() => setReactionsEnabledLock(Boolean(!reactionsEnabledLock))}/></td>
								</tr>
								<tr>
									<td>{localRecordingMgmtLabel()}</td>
									<td><Checkbox disabled={(localRecordingEnabledLock && !superAdmin) || fieldsDisabled} checked={localRecordingEnabledUnmanaged} onClick={() => setLocalRecordingEnabledUnmanaged(Boolean(!localRecordingEnabledUnmanaged))} /></td>
									<td><Checkbox disabled={!superAdmin || fieldsDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={localRecordingEnabledLock} onClick={() => setLocalRecordingEnabledLock(Boolean(!localRecordingEnabledLock))} /></td>
								</tr>
								<tr>
									<td>{chatServiceLabel()}</td>
									<td><Checkbox disabled={(chatEnabledLock && !superAdmin) || fieldsDisabled} checked={chatEnabledUnmanaged} onClick={() => setChatEnabledUnmanaged(Boolean(!chatEnabledUnmanaged))} /></td>
									<td><Checkbox disabled={!superAdmin || fieldsDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={chatEnabledLock} onClick={() => setChatEnabledLock(Boolean(!chatEnabledLock))} /></td>
								</tr>
								<tr>
									<td>{breakoutRoomsServiceLabel()}</td>
									<td><Checkbox disabled={(breakoutsEnabledLock && !superAdmin) || fieldsDisabled} checked={breakoutsEnabledUnmanaged} onClick={() => setBreakoutsEnabledUnmanaged(Boolean(!breakoutsEnabledUnmanaged))} /></td>
									<td><Checkbox disabled={!superAdmin || fieldsDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={breakoutsEnabledLock} onClick={() => setBreakoutsEnabledLock(Boolean(!breakoutsEnabledLock))} /></td>
								</tr>
								<tr>
									<td>{filesharingServiceLabel()}</td>
									<td><Checkbox disabled={(filesharingEnabledLock && !superAdmin) || fieldsDisabled} checked={filesharingEnabledUnmanaged} onClick={() => setFilesharingEnabledUnmanaged(Boolean(!filesharingEnabledUnmanaged))} /></td>
									<td><Checkbox disabled={!superAdmin || fieldsDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={filesharingEnabledLock} onClick={() => setFilesharingEnabledLock(Boolean(!filesharingEnabledLock))} /></td>
								</tr>
								<tr>
									<td><Tooltip title={meetingTimeLimitMgmtTooltipLabel()} placement="right"><span>{meetingTimeLimitMgmtLabel()}</span></Tooltip></td>
									<td>
										<TextField
											id="maxMeetingMinutesUnmanaged"
											type="number"
											size="small"
											sx={{ width: '7em' }}
											disabled={(maxMeetingMinutesLock && !superAdmin) || fieldsDisabled}
											onChange={(event) => setMaxMeetingMinutesUnmanaged(event.target.value)}
											value={maxMeetingMinutesUnmanaged}
											slotProps={{ htmlInput: { min: 0, max: 1440, step: 1, 'aria-label': meetingTimeLimitMgmtLabel() } }}
										/>
									</td>
									<td><Checkbox disabled={!superAdmin || fieldsDisabled} checkedIcon={<LockIcon />} icon={<LockOpenIcon />} checked={maxMeetingMinutesLock} onClick={() => setMaxMeetingMinutesLock(Boolean(!maxMeetingMinutesLock))} /></td>
								</tr>
								<AttendanceDefaults
									days={attendanceDays}
									setDays={setAttendanceDays}
									lock={attendanceDaysLock}
									setLock={setAttendanceDaysLock}
									disabled={(attendanceDaysLock && !superAdmin) || fieldsDisabled}
									lockDisabled={!superAdmin || fieldsDisabled}
								/>
							</tbody>
						</table>
						<Grid size={8}>

							<TextField
								margin="dense"
								id="tracker"
								error={false}
								label={roomTrackerLabel()}
								type="text"
								fullWidth
								disabled={fieldsDisabled}
								onChange={handleTracker}
								value={tracker}
								helperText={tracker === '' ? trackerHelperTextLabel() : undefined}
							/>
						</Grid>
						<Grid size={4}>
							<TextField
								required
								margin="dense"
								id="maxFileSize"
								label={maxFileSizedLabel()}
								type="number"
								fullWidth
								disabled={fieldsDisabled}
								onChange={handlemaxFileSize}
								value={maxFileSize}
								slotProps = {{ input: {
									endAdornment: <InputAdornment position="end">MB</InputAdornment>,
								} }}
							/>
						</Grid>
						<TextField
							margin="dense"
							id="background"
							label={roomBackgroundURLLabel()}
							type="text"
							fullWidth
							disabled={fieldsDisabled}
							onChange={handleBackgroundChange}
							value={background}
						/>
						<TextField
							margin="dense"
							id="Logo"
							label={roomLogoURLLabel()}
							type="text"
							fullWidth
							disabled={fieldsDisabled}
							onChange={handleLogoChange}
							value={logo}
						/>
						<Autocomplete
							options={roles}
							getOptionLabel={(option) => option.name}
							fullWidth
							disableClearable
							disabled={fieldsDisabled}
							onChange={handleDefaultRoleId}
							value={defaultRoleIdOption}
							sx={{ marginTop: '8px' }}
							renderInput={(params) => <TextField required {...params} label={defaultRoleIdLabel()} />}

						/>
						{/* 						<Autocomplete
							options={roles}
							getOptionLabel={(option) => option.name}
							fullWidth
							disableClearable
							onChange={handleTenantPermissionLimitRole}
							value={tenantPermissionLimitRoleOption}
							sx={{ marginTop: '8px' }}
							renderInput={(params) => <TextField required {...params} label={'tenantPermissionLimitRole'} />}
						/> */}
					</Grid>
					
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
					const ttenantId: unknown = row.original.tenantId;

					if (typeof tid === 'number') {
						setId(tid);
					} else if (typeof tid == 'string') {
						setId(parseInt(tid));
					}

					if (typeof ttenantId === 'number') {
						const ttenant = tenants.find((x) => x.id == ttenantId);

						if (ttenant) {
							setTenantIdOption(ttenant);
						}
						setTenantId(ttenantId);
					} else if (typeof ttenantId === 'string') {
						const ttenant = tenants.find((x) => x.id == parseInt(ttenantId));

						if (ttenant) {
							setTenantIdOption(ttenant);
						}
						setTenantId(parseInt(ttenantId));
					} else {
						setTenantId(0);
					}
			
					const d = data.find((dt) => dt.id == tid);

					if (d) {
						setTenantId(parseInt(d.tenantId));
						setNumberLimit(parseInt(d.numberLimit));
						setLiveNumberLimit(parseInt(d.liveNumberLimit)|1000);
						setUserManagedRoomNumberLimit(parseInt(d.userManagedRoomNumberLimit));
						setManagerManagedRoomNumberLimit(parseInt(d.managerManagedRoomNumberLimit));
						setDisableUnmanaged(Boolean(d.disableUnmanaged));
						setDisableUnmanagedLock(Boolean(d.disableUnmanagedLock));
						setEndToEndEncryption(d.endToEndEncryption == null ? null : Boolean(d.endToEndEncryption));
						setEndToEndEncryptionLock(Boolean(d.endToEndEncryptionLock));
						setLockUnmanaged(Boolean(d.lockedUnmanaged));
						setRaiseHandEnabledUnmanaged(Boolean(d.raiseHandEnabledUnmanaged));
						setLocalRecordingEnabledUnmanaged(Boolean(d.localRecordingEnabledUnmanaged));
						setLockLock(Boolean(d.lockedLock));
						setRaiseHandEnabledLock(Boolean(d.raiseHandEnabledLock));
						setLocalRecordingEnabledLock(Boolean(d.localRecordingEnabledLock));
						setChatEnabledUnmanaged(Boolean(d.chatEnabledUnmanaged));
						setBreakoutsEnabledUnmanaged(Boolean(d.breakoutsEnabledUnmanaged));
						setFilesharingEnabledUnmanaged(Boolean(d.filesharingEnabledUnmanaged));
						setChatEnabledLock(Boolean(d.chatEnabledLock));
						setBreakoutsEnabledLock(Boolean(d.breakoutsEnabledLock));
						setFilesharingEnabledLock(Boolean(d.filesharingEnabledLock));
						setMaxMeetingMinutesUnmanaged(d.maxMeetingMinutesUnmanaged == null ? '' : String(d.maxMeetingMinutesUnmanaged));
						setMaxMeetingMinutesLock(Boolean(d.maxMeetingMinutesLock));
						setAttendanceDays(d.attendanceDays ? String(d.attendanceDays) : null);
						setAttendanceDaysLock(Boolean(d.attendanceDaysLock));
						setTracker(d.tracker || '');
						setMaxFileSize(parseInt(d.maxFileSize));
						setBackground(d.background || '');
						setLogo(d.logo || '');
						setDefaultRoleId(parseInt(d.defaultRoleId));
						setReactionsEnabledLock(Boolean(d.reactionsEnabledLock));
						setReactionsEnabledUnmanaged(Boolean(d.reactionsEnabledUnmanaged));
						// eslint-disable-next-line no-shadow
						setDefaultRoleIdOption(roles.find((r) => parseInt(d.defaultRoleId)==r.id)|| undefined);
						// setTenantPermissionLimitRole(parseInt(d.tenantPermissionLimitRole));
						// setTenantPermissionLimitRoleOption(roles.find((r) => parseInt(d.tenantPermissionLimitRole) == r.id)|| undefined);
					}
					handleClickOpenNoreset();

				}
			})}
			columns={columns}
			data={tableData} // fallback to array if data is undefined
			initialState={{
				columnVisibility: {
				}
			}}
			state={{ isLoading }}
		/>
	</>;
};

export default DefaultTable;
