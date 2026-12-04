import { useEffect, useMemo, useState } from 'react';
import { Autocomplete, Box, Button, Chip, Collapse, Dialog, DialogTitle, DialogContent, DialogContentText, TextField, DialogActions, FormControlLabel, Checkbox, MenuItem, Tooltip } from '@mui/material';
// eslint-disable-next-line camelcase
import { MaterialReactTable, type MRT_ColumnDef } from 'material-react-table';
import { useMRTLocalization } from '../../../utils/mrtLocalization';
import { BotPolicy, botPolicies, Tenant, TenantOptionTypes } from '../../../utils/types';
import { MAX_BOT_JOBS_PER_ROOM, parseMaxBotJobs } from '../../../utils/botJobs';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { regionsForSave } from '../../../utils/tenantRegions';
import { createData, deleteData, getData, patchData } from '../../../store/actions/managementActions';
import TenantFQDNTable from './TenatnFQDN';
import TenantOAuthTable from './TenantOAuth';
import TenantInviteConfigPanel from './TenantInviteConfig';
import TenantBotCredentialTable from './TenantBotCredential';
import { invitationLocales } from '../../../utils/intlManager';
import LanguageName from '../../languageselector/LanguageName';
import { addNewLabel, allowedMediaNodeRegionsLabel, tenantLocaleLabel, tenantLocaleNoneLabel, tenantLocaleTooltipLabel, applyLabel, authenticationLabel, botProvidersLabel, botPolicyLabel, botPolicyOptionLabel, botPolicyTooltipLabel, botsLabel, cancelLabel, deleteLabel, descLabel, fqdnLabel, genericItemDescLabel, hideUserDetailsLabel, inviteEmailConfigLabel, limitMediaNodeRegionsLabel, manageItemLabel, maxBotJobsPerRoomHelperLabel, maxBotJobsPerRoomLabel, maxBotJobsPerRoomTooltipLabel, mediaNodeRegionsLabel, nameLabel, selectAtLeastOneRegionLabel, tenantLabel } from '../../translated/translatedComponents';
import { managamentActions } from '../../../store/slices/managementSlice';
import edumeetConfig from '../../../utils/edumeetConfig';
export interface TenantProp {
	tenantId: number;
}

const TenantTable = () => {

	const dispatch = useAppDispatch();
	const localization = useMRTLocalization();
	const { superAdmin } = useAppSelector((state) => state.management);

	// eslint-disable-next-line camelcase
	const columns = useMemo<MRT_ColumnDef<Tenant>[]>(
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
				// filtering/search must see the joined region list, not the raw array
				id: 'allowedMediaNodeRegions',
				accessorFn: (row) => {
					const v = row.allowedMediaNodeRegions as string[] | null | undefined;

					return v && v.length > 0 ? v.join(', ') : '—';
				},
				header: mediaNodeRegionsLabel(),
			}
		],
		[],
	);

	const knownRegions = edumeetConfig.knownRegions ?? [];

	const tenants: TenantOptionTypes = useAppSelector((state) => state.management.tenants);
	
	const [ isLoading, setIsLoading ] = useState(false);
	const [ id, setId ] = useState(0);
	const [ name, setName ] = useState('');
	const [ description, setDescription ] = useState('');
	const [ hideUserDetails, setHideUserDetails ] = useState(true);
	const [ limitRegions, setLimitRegions ] = useState(false);
	const [ allowedMediaNodeRegions, setAllowedMediaNodeRegions ] = useState<string[]>([]);
	const [ botPolicy, setBotPolicy ] = useState<BotPolicy>('disabled');
	const [ maxBotJobs, setMaxBotJobs ] = useState('');
	const [ locale, setLocale ] = useState('');

	async function fetchProduct() {
		setIsLoading(true);

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		dispatch(getData('tenants')).then((tdata: any) => {
			if (tdata != undefined) {
				dispatch(managamentActions.setTenants(tdata.data));
			}
			setIsLoading(false);

		});
	}

	useEffect(() => {
		fetchProduct();
	}, []);

	const [ open, setOpen ] = useState(false);

	const handleClickOpen = () => {
		setId(0);
		setName('');
		setDescription('');
		setHideUserDetails(true);
		setLimitRegions(false);
		setAllowedMediaNodeRegions([]);
		setOpen(true);
		setBotPolicy('disabled');
		setMaxBotJobs('');
		setLocale('');
	};

	const handleClickOpenNoreset = () => {
		setOpen(true);
	};

	const handleNameChange = (event: { target: { value: React.SetStateAction<string>; }; }) => {
		setName(event.target.value);
	};
	const handleDescriptionChange = (event: { target: { value: React.SetStateAction<string>; }; }) => {
		setDescription(event.target.value);
	};

	const handleClose = () => {
		setOpen(false);
	};

	const delTenant = async () => {

		// add new data / mod data / error
		// eslint-disable-next-line no-alert
		if (id != 0 && confirm('Are you sure?')) {
			dispatch(deleteData(id, 'tenants')).then(() => {
				fetchProduct();
				setOpen(false);
			});

		}
	};

	const maxBotJobsValue = parseMaxBotJobs(maxBotJobs);
	// The media node regions are the operator's: only a super admin sets them, and the
	// management server refuses a change by anyone else. Tenant admins see them read-only.
	const canEditRegions = superAdmin;
	const canApply = name.trim() !== '' && (!canEditRegions || !limitRegions || allowedMediaNodeRegions.length > 0) && maxBotJobsValue !== undefined;

	const addTenant = async () => {
		if (!canApply) return;

		const regionsPayload = regionsForSave(canEditRegions, limitRegions, allowedMediaNodeRegions);

		// add new data / mod data / error
		if (id === 0) {
			dispatch(createData({ name, description, hideUserDetails, ...regionsPayload, botPolicy, maxBotJobsPerRoom: maxBotJobsValue, locale: locale || null }, 'tenants')).then(() => {
				fetchProduct();
				setOpen(false);
			});

		} else {
			dispatch(patchData(id, { name: name, description: description, hideUserDetails: hideUserDetails, ...regionsPayload, botPolicy, maxBotJobsPerRoom: maxBotJobsValue, locale: locale || null }, 'tenants')).then(() => {
				fetchProduct();
				setOpen(false);
			});
		}

	};
	
	return <>
		<div>
			<Button variant="outlined" disabled={!superAdmin} onClick={() => handleClickOpen()}>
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
					/>
					<TextField
						margin="dense"
						id="description"
						label={descLabel()}
						type="text"
						fullWidth
						onChange={handleDescriptionChange}

						value={description}
					/>
					<div>
						<FormControlLabel
							control={<Checkbox checked={hideUserDetails} onChange={() => setHideUserDetails(!hideUserDetails)} />}
							label={hideUserDetailsLabel()}
						/>
					</div>
					{knownRegions.length > 0 && <div>
						<FormControlLabel
							control={
								<Checkbox
									checked={limitRegions}
									disabled={!canEditRegions}
									onChange={(_, checked) => {
										setLimitRegions(checked);
										if (!checked) setAllowedMediaNodeRegions([]);
									}}
								/>
							}
							label={limitMediaNodeRegionsLabel()}
						/>
						<Collapse in={limitRegions}>
							<Box sx={{ ml: 4, mt: 1 }}>
								<Autocomplete
									multiple
									disabled={!canEditRegions}
									options={knownRegions}
									value={allowedMediaNodeRegions}
									onChange={(_, value) => setAllowedMediaNodeRegions(value)}
									renderValue={(values, getTagProps) =>
										values.map((opt, i) => {
											const { key, ...rest } = getTagProps({ index: i });

											return <Chip key={key} label={opt} {...rest} />;
										})}
									renderInput={(params) => (
										<TextField
											{...params}
											margin="dense"
											label={allowedMediaNodeRegionsLabel()}
											error={canEditRegions && limitRegions && allowedMediaNodeRegions.length === 0}
											helperText={
												canEditRegions && limitRegions && allowedMediaNodeRegions.length === 0
													? selectAtLeastOneRegionLabel()
													: ' '
											}
										/>
									)}
								/>
							</Box>
						</Collapse>
					</div>}
					{ id !=0 && <>
						<h4>{`${tenantLabel()} ${fqdnLabel()}`}</h4>
						<TenantFQDNTable tenantId={id} />
						<h4>{`${tenantLabel()} ${authenticationLabel()}`}</h4>
						<TenantOAuthTable tenantId={id} />
						<h4>{`${tenantLabel()} ${inviteEmailConfigLabel()}`}</h4>
						<Tooltip title={tenantLocaleTooltipLabel()} placement="top-start">
							<TextField
								select
								margin="dense"
								id="tenantLocale"
								label={tenantLocaleLabel()}
								fullWidth
								value={locale}
								onChange={(event) => setLocale(event.target.value)}
							>
								<MenuItem value="">{tenantLocaleNoneLabel()}</MenuItem>
								{ invitationLocales.map((entry) => <MenuItem key={entry.file} value={entry.file}><LanguageName language={entry} /></MenuItem>) }
								{ locale && !invitationLocales.some((entry) => entry.file === locale) && <MenuItem value={locale}>{locale}</MenuItem> }
							</TextField>
						</Tooltip>
						<TenantInviteConfigPanel tenantId={id} />
						<h4>{botsLabel()}</h4>
						<Tooltip title={botPolicyTooltipLabel()} placement="top-start">
							<TextField
								select
								margin="dense"
								id="botPolicy"
								label={botPolicyLabel()}
								fullWidth
								value={botPolicy}
								onChange={(event) => setBotPolicy(event.target.value as BotPolicy)}
							>
								{ botPolicies.map((policy) => <MenuItem key={policy} value={policy}>{botPolicyOptionLabel(policy)}</MenuItem>) }
							</TextField>
						</Tooltip>
						<Tooltip title={maxBotJobsPerRoomTooltipLabel()} placement="top-start">
							<TextField
								margin="dense"
								id="maxBotJobsPerRoom"
								label={maxBotJobsPerRoomLabel()}
								fullWidth
								value={maxBotJobs}
								onChange={(event) => setMaxBotJobs(event.target.value)}
								error={maxBotJobsValue === undefined}
								helperText={maxBotJobsPerRoomHelperLabel()}
								slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: String(MAX_BOT_JOBS_PER_ROOM).length } }}
							/>
						</Tooltip>
						<h5>{botProvidersLabel()}</h5>
						<TenantBotCredentialTable tenantId={id} />
					</>}

				</DialogContent>
				<DialogActions>
					<Button onClick={delTenant} color='warning' disabled={!superAdmin}>{deleteLabel()}</Button>
					<Button onClick={handleClose}>{cancelLabel()}</Button>
					<Button onClick={addTenant} disabled={!canApply}>{applyLabel()}</Button>
				</DialogActions>
			</Dialog>
		</div>
		<MaterialReactTable localization={localization}
			muiTableBodyRowProps={({ row }) => ({
				onClick: () => {

					const r = row.getAllCells();

					const tid = r[0].getValue();
					const tname = r[1].getValue();
					const tdescription = r[2].getValue();

					if (typeof tid === 'number') {
						setId(tid);
					} else if (typeof tid == 'string') {
						setId(parseInt(tid));
					}

					if (typeof tname === 'string') {
						setName(tname);
					}

					if (typeof tdescription === 'string') {
						setDescription(tdescription);
					} else {
						setDescription('');
					}

					const tenantData = tenants.find((t) => t.id == tid);

					setHideUserDetails(tenantData?.hideUserDetails !== false);

					const regions = tenantData?.allowedMediaNodeRegions;
					const hasRegions = Array.isArray(regions) && regions.length > 0;

					setLimitRegions(hasRegions);
					setAllowedMediaNodeRegions(hasRegions ? regions : []);
					setBotPolicy(botPolicies.find((policy) => policy === tenantData?.botPolicy) ?? 'disabled');
					setMaxBotJobs(tenantData?.maxBotJobsPerRoom == null ? '' : String(tenantData.maxBotJobsPerRoom));
					// Kept as stored even when the list does not offer it, so an unrelated edit cannot clear it.
					setLocale(typeof tenantData?.locale === 'string' ? tenantData.locale : '');

					handleClickOpenNoreset();

				}
			})}
			columns={columns}
			data={tenants} // fallback to array if data is undefined
			initialState={{
				columnVisibility: {}
			}}
			state={{ isLoading }} /></>;
};

export default TenantTable;
