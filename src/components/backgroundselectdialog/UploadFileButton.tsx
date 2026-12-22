import { CloudUpload } from '@mui/icons-material';
import { Button, CircularProgress } from '@mui/material';
import React, { useState } from 'react';
import { addImageLabel } from '../translated/translatedComponents';
import { saveImage } from '../../store/actions/meActions';
import { useAppDispatch } from '../../store/hooks';
import { ThumbnailItem } from '../../services/clientImageService';

interface UploadFileButtonProps {
	// eslint-disable-next-line no-unused-vars
	afterImageUploadHook?: (uploadedThumbnailItem: ThumbnailItem) => unknown;
}

export const UploadImageButton = ({ afterImageUploadHook }: UploadFileButtonProps): React.JSX.Element => {
	const dispatch = useAppDispatch();
	const [ adding, setAdding ] = useState(false);

	const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(event.target.files ?? []);

		event.target.value = '';

		if (!files.length) return;

		setAdding(true);

		try {
			let newThumbnail;

			for (const file of files) {
				newThumbnail = (await dispatch(saveImage(file))) ?? newThumbnail;
			}

			if (newThumbnail) afterImageUploadHook?.(newThumbnail);
		} finally {
			setAdding(false);
		}
	};

	return (
		<Button
			component="label"
			role={undefined}
			size='small'
			disabled={adding}
			startIcon={adding ? <CircularProgress size={16} color='inherit' /> : <CloudUpload />}
			variant="contained"
		>
			{ addImageLabel() }
			<input
				hidden
				multiple
				accept='image/*'
				onChange={ handleFileUpload }
				type='file' />
		</Button>
	);
};

export default UploadImageButton;
