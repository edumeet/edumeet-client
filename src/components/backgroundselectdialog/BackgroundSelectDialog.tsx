import { useEffect } from 'react';
import { loadUserBackground } from '../../store/actions/meActions';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { meActions } from '../../store/slices/meSlice';
import { uiActions } from '../../store/slices/uiSlice';
import GenericDialog from '../genericdialog/GenericDialog';
import { selectBackgroundLabel } from '../translated/translatedComponents';
import BackgroundPicker from './BackgroundPicker';
import BackgroundDialogActions from './BackgroundDialogActions';
import { RoomBackgroundPreview } from './RoomBackgroundPreview';
import RoomBackgroundTile from './RoomBackgroundTile';

const BackgroundSelectDialog = (): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const backgroundSelectDialogOpen = useAppSelector((state) => state.ui.backgroundSelectDialogOpen);
	const selectedBackground = useAppSelector((state) => state.me.selectedDestop);

	useEffect(() => {
		const checkForSavedBackground = async () => {
			await dispatch(loadUserBackground());
		};

		checkForSavedBackground();
	}, []);

	const handleCloseDialog = (): void => {
		dispatch(uiActions.setUi({ backgroundSelectDialogOpen: !backgroundSelectDialogOpen }));
	};

	return (
		<GenericDialog
			open={backgroundSelectDialogOpen}
			onClose={handleCloseDialog}
			maxWidth='md'
			title={selectBackgroundLabel()}
			content={
				<BackgroundPicker
					selectedBackground={ selectedBackground }
					setSelectedBackground={ (selected) => dispatch(meActions.setSelectedDestop(selected)) }
					defaultTile={<RoomBackgroundTile />}>
					<RoomBackgroundPreview selectedBackground={ selectedBackground?.imageUrl } />
				</BackgroundPicker>
			}
			actions={ <BackgroundDialogActions onClose={ handleCloseDialog } /> }
		/>
	);
};

export default BackgroundSelectDialog;
