import { useContext, useEffect, useState } from 'react';
import { StateConsumer } from '../../store/slices/consumersSlice';
import { ServiceContext } from '../../store/store';
import { VolumeWatcher } from '../../utils/volumeWatcher';

/**
 * The scaled volume (0 to 10) of a remote audio consumer, as its volume
 * watcher reports it. 0 when there is no consumer or no watcher.
 */
export const useConsumerVolume = (consumer?: StateConsumer): number => {
	const { mediaService } = useContext(ServiceContext);
	const [ volume, setVolume ] = useState(0);

	useEffect(() => {
		const volumeWatcher = consumer
			? mediaService.getConsumer(consumer.id)?.appData.volumeWatcher as VolumeWatcher | undefined
			: undefined;

		setVolume(volumeWatcher?.lastScaledVolume ?? 0);

		const onVolumeChange = ({ scaledVolume }: { scaledVolume: number }): void => setVolume(scaledVolume);

		volumeWatcher?.on('volumeChange', onVolumeChange);

		return () => {
			volumeWatcher?.off('volumeChange', onVolumeChange);
		};
	}, [ consumer ]);

	return volume;
};
