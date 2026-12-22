import EventEmitter from 'events';
import type { Device } from 'mediasoup-client';
import { Device as PeerDevice } from 'ortc-p2p/lib/Device';
import type { Consumer as PeerConsumer } from 'ortc-p2p/lib/Consumer';
import type { Transport as PeerTransport } from 'ortc-p2p/lib/Transport';
import type { Consumer } from 'mediasoup-client/lib/Consumer';
import type { Transport } from 'mediasoup-client/lib/Transport';
import type { RtpCapabilities } from 'mediasoup-client/lib/RtpParameters';
import { SignalingService } from './signalingService';
import hark from 'hark';
import { VolumeWatcher } from '../utils/volumeWatcher';
import type { DataConsumer } from 'mediasoup-client/lib/DataConsumer';
import type { DataProducer, DataProducerOptions } from 'mediasoup-client/lib/DataProducer';
import { ResolutionWatcher } from '../utils/resolutionWatcher';
import { ClientMonitor, ClientMonitorEvents } from '@observertc/client-monitor-js';
import { obfuscateDisplayNameForMonitoring } from '../utils/displayName';
import { safePromise } from '../utils/safePromise';
import { ProducerSource } from '../utils/types';
import { MediaSender } from '../utils/mediaSender';
import type { E2eeService } from './e2eeService';
import { Logger } from '../utils/Logger';
import edumeetConfig from '../utils/edumeetConfig';
import { audioOnlyCapabilities, transcriberPage } from '../utils/botJobs';
import { preferredSpatialLayer } from '../utils/preferredSpatialLayer';
import { fileService } from '../store/store';

const logger = new Logger('MediaService');

declare global {
	interface Window {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		webkitSpeechRecognition: any;
	}
}

export type ProducerCodec = 'video/vp8' | 'video/vp9' | 'video/h264' | 'audio/opus';
export type MediaChange = 'pause' | 'resume' | 'close';

export interface MediaCapabilities {
	canSendMic: boolean;
	canSendWebcam: boolean;
}

export interface LocalCapabilities {
	canShareScreen: boolean;
	canRecord: boolean;
	canTranscribe: boolean;
}

export interface PeerTranscript {
	id: string;
	transcript: string;
	peerId: string;
	done: boolean;
}

type MediaSenders = {
	// eslint-disable-next-line no-unused-vars
	[key in ProducerSource]: MediaSender;
};

export type Transcript = Omit<PeerTranscript, 'peerId'>;

const changeEvent = {
	pause: 'Paused',
	resume: 'Resumed',
	close: 'Closed',
	consumerPaused: 'pause',
	consumerResumed: 'resume',
	consumerClosed: 'close',
	producerPaused: 'pause',
	producerResumed: 'resume',
	producerClosed: 'close',
	peerCloseProducer: 'close',
	peerPauseProducer: 'pause',
	peerResumeProducer: 'resume',
};

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export declare interface MediaService {
	// eslint-disable-next-line no-unused-vars
	on(event: 'consumerCreated', listener: (consumer: Consumer, paused: boolean, producerPaused: boolean, peerConsumer: boolean) => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'dataConsumerCreated', listener: (dataConsumer: DataConsumer) => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'consumerClosed', listener: (consumer: Consumer) => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'dataConsumerClosed', listener: (dataConsumer: DataConsumer) => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'consumerPaused', listener: (consumer: Consumer) => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'consumerResumed', listener: (consumer: Consumer) => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'consumerScore', listener: (consumerId: string, score: number) => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'mediaClosed', listener: (source: ProducerSource, trackId?: string) => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'transcriptionStarted', listener: () => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'transcriptionStopped', listener: () => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'transcript', listener: (transcription: PeerTranscript) => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'lostMediaServer', listener: () => void): this;
	// eslint-disable-next-line no-unused-vars
	on(event: 'noMediaServer', listener: () => void): this;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class MediaService extends EventEmitter {
	private signalingService: SignalingService;

	public mediasoup?: Device;
	private deviceLoad?: Promise<Device>;
	public iceServers: RTCIceServer[] = [];
	public sendTransport: Transport | undefined;
	public recvTransport: Transport | undefined;
	private consumers: Map<string, Consumer | PeerConsumer> = new Map();
	private consumerCreationState: Map<string, { paused: boolean; closed: boolean; }> = new Map();
	public consumerCurrentLayers = new Map<string, { spatialLayer?: number; temporalLayer?: number }>();
	public consumerPreferredLayers = new Map<string, { spatialLayer: number; temporalLayer: number }>();
	private dataConsumers: Map<string, DataConsumer> = new Map();
	private dataProducers: Map<string, DataProducer> = new Map();

	public previewMicTrack: MediaStreamTrack | null = null;
	public previewWebcamTrack: MediaStreamTrack | null = null;
	public previewMicRequest = 0;
	public previewWebcamRequest = 0;

	public mediaSenders: MediaSenders;
	public e2eeService?: E2eeService; // set by store.tsx; attaches encrypt/decrypt transforms when E2EE is on

	private peerDevices: Map<string, PeerDevice> = new Map(); // PeerId -> P2PDevice
	private peerSendTransports: Map<string, Promise<PeerTransport>> = new Map(); // PeerId -> P2PTransport
	private peerRecvTransports: Map<string, Promise<PeerTransport>> = new Map(); // PeerId -> P2PTransport

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	private speechRecognition?: any;
	private speechRecognitionRunning = false;
	private transcriptionProducer?: DataProducer;
	// A track can be rendered by several <video> elements at once (tile plus
	// fullscreen or windowed view); the monitor gets the largest one.
	private inboundVideoElements = new Map<string, HTMLVideoElement[]>();

	// eslint-disable-next-line no-unused-vars
	public rejectMediaReady!: (error: Error) => void;
	public resolveMediaReady!: () => void;
	public mediaReady!: ReturnType<typeof safePromise>;

	// eslint-disable-next-line no-unused-vars
	public rejectTransportsReady!: (error: Error) => void;
	public resolveTransportsReady!: () => void;
	public transportsReady!: ReturnType<typeof safePromise>;

	constructor(
		{ signalingService }: { signalingService: SignalingService },
		// eslint-disable-next-line no-unused-vars
		public readonly monitor?: ClientMonitor,
	) {
		super();

		this.signalingService = signalingService;

		this.mediaSenders = {
			mic: new MediaSender(this, this.signalingService, 'mic').on('closed', (trackId) => this.emit('mediaClosed', 'mic', trackId)),
			webcam: new MediaSender(this, this.signalingService, 'webcam').on('closed', (trackId) => this.emit('mediaClosed', 'webcam', trackId)),
			screen: new MediaSender(this, this.signalingService, 'screen').on('closed', (trackId) => this.emit('mediaClosed', 'screen', trackId)),
			screenaudio: new MediaSender(this, this.signalingService, 'screenaudio').on('closed', (trackId) => this.emit('mediaClosed', 'screenaudio', trackId)),
			extravideo: new MediaSender(this, this.signalingService, 'extravideo').on('closed', (trackId) => this.emit('mediaClosed', 'extravideo', trackId)),
			extraaudio: new MediaSender(this, this.signalingService, 'extraaudio').on('closed', (trackId) => this.emit('mediaClosed', 'extraaudio', trackId)),
		};

		// client-monitor-js keeps the issues of a closed peer connection active for good,
		// so after a reconnect the old transports' failed ICE kept the connectivity check red.
		this.monitor?.on('new-peerconnnection-monitor', ({ peerConnectionMonitor }) => {
			peerConnectionMonitor.once('close', () => peerConnectionMonitor.issues.resolveAll('peer connection closed'));
		});

		this.reset();
	}

	public init(): void {
		this.handleSignaling();
	}

	public reset(): void {
		if (this.mediasoup) this.monitor?.removeSource(this.mediasoup);
		this.mediasoup = undefined;
		this.deviceLoad = undefined;
		this.iceServers = [];

		this.rejectMediaReady?.(new Error('MediaService has been reset'));

		this.mediaReady = safePromise(new Promise<void>((resolve, reject) => {
			this.resolveMediaReady = resolve;
			this.rejectMediaReady = reject;
		}));

		this.rejectTransportsReady?.(new Error('MediaService has been reset'));

		this.transportsReady = safePromise(new Promise<void>((resolve, reject) => {
			this.resolveTransportsReady = resolve;
			this.rejectTransportsReady = reject;
		}));

		this.createTransports().catch((error) => logger.error('error on creating transports [error:%o]', error));
	}

	public close(): void {
		logger.debug('close()');

		// This will close all consumers and producers.
		this.sendTransport?.close();
		this.recvTransport?.close();

		// The transcription's data producer went with the send transport; recognition would keep running without a channel.
		this.stopTranscription();
	}

	public setP2PMode(p2pMode: boolean): void {
		logger.debug('setP2PMode() [p2pMode:%s]', p2pMode);

		for (const mediaSender of Object.values(this.mediaSenders)) {
			if (p2pMode) mediaSender.startP2P();
			else mediaSender.stopP2P();
		}
	}

	public addPeerId(peerId: string): void {
		for (const mediaSender of Object.values(this.mediaSenders)) {
			mediaSender.addPeerId(peerId);
		}
	}

	public removePeerId(peerId: string): void {
		for (const mediaSender of Object.values(this.mediaSenders)) {
			mediaSender.removePeerId(peerId);
		}
	}

	public getConsumer(consumerId: string): Consumer | PeerConsumer | undefined {
		return this.consumers.get(consumerId);
	}

	public getConsumers(): (Consumer | PeerConsumer)[] {
		return Array.from(this.consumers.values());
	}

	private handleSignaling(): void {
		this.signalingService.on('request', async (request, respond, reject) => {
			try {
				switch (request.method) {
					case 'mediaConfiguration': {
						const { routerRtpCapabilities, iceServers } = request.data;

						this.iceServers = iceServers;

						fileService.reinitWithIceServers(iceServers);

						const { recvRtpCapabilities } = await this.receiveRouterRtpCapabilities(routerRtpCapabilities);
						const rtpCapabilities = transcriberPage(window.location.href) && recvRtpCapabilities
							? audioOnlyCapabilities(recvRtpCapabilities)
							: recvRtpCapabilities;

						respond({ rtpCapabilities });

						this.resolveMediaReady();

						break;
					}

					default: {
						reject(`unknown method "${request.method}"`);
					}
				}
			} catch (error) {
				logger.error('error on signalService "request" event [error:%o]', error);

				reject(error);
			}
		});

		this.signalingService.on('notification', async (notification) => {
			try {
				switch (notification.method) {
					case 'turnCredentials': {
						const { iceServers } = notification.data;

						this.iceServers = iceServers;

						fileService.reinitWithIceServers(iceServers);

						break;
					}

					case 'peerClosed': {
						const { peerId } = notification.data;

						const peerSendTransport = this.peerSendTransports.get(peerId);
						const peerRecvTransport = this.peerRecvTransports.get(peerId);

						if (peerSendTransport) peerSendTransport.then((transport) => transport.close());
						if (peerRecvTransport) peerRecvTransport.then((transport) => transport.close());

						this.peerSendTransports.delete(peerId);
						this.peerRecvTransports.delete(peerId);
						this.peerDevices.delete(peerId);

						break;
					}

					case 'peerLoad': {
						const { peerId, rtpCapabilities } = notification.data;

						const peerDevice = this.getPeerDevice(peerId);

						await peerDevice.load({ remoteRtpCapabilities: rtpCapabilities });

						break;
					}

					case 'peerConnect': {
						const { peerId, dtlsParameters, iceParameters, direction } = notification.data;
						const transport = await this.getPeerTransport(peerId, direction === 'send' ? 'recv' : 'send');

						await transport.connect({ dtlsParameters, iceParameters });

						break;
					}

					case 'candidate': {
						const { peerId, candidate, direction } = notification.data;
						const transport = await this.getPeerTransport(peerId, direction === 'send' ? 'recv' : 'send');

						await transport.addIceCandidate({ candidate });

						break;
					}

					case 'peerProduce': {
						const { peerId, id, kind, rtpParameters, appData } = notification.data;

						this.consumerCreationState.set(id, { paused: false, closed: false });

						let peerConsumer: PeerConsumer | undefined;

						try {
							const peerTransport = await this.getPeerTransport(peerId, 'recv');

							peerConsumer = await peerTransport.consume({
								id,
								kind,
								rtpParameters,
								appData: {
									...appData,
									peerId,
									peerConsumer: true,
								},
							});
						} catch (consumeError) {
							logger.warn('peerProduce: consume() failed, retrying [peerId: %s, id: %s, error: %o]', peerId, id, consumeError);

							try {
								await new Promise<void>((resolve) => setTimeout(resolve, 500));
								const peerTransport = await this.getPeerTransport(peerId, 'recv');

								peerConsumer = await peerTransport.consume({
									id,
									kind,
									rtpParameters,
									appData: {
										...appData,
										peerId,
										peerConsumer: true,
									},
								});
							} catch (retryError) {
								logger.error('peerProduce: consume() failed after retry [peerId: %s, id: %s, error: %o]', peerId, id, retryError);
							}
						}

						if (!peerConsumer) {
							this.consumerCreationState.delete(id);

							break;
						}

						const {
							paused: consumerPaused,
							closed,
						} = this.consumerCreationState.get(id) || {
							paused: false,
							closed: false,
						};

						peerConsumer.appData.producerPaused = consumerPaused;

						if (closed) {
							this.consumerCreationState.delete(id);
							peerConsumer.close();

							return;
						}

						if (kind === 'audio') {
							try {
								const { track } = peerConsumer;
								const harkStream = new MediaStream();

								harkStream.addTrack(track);

								const consumerHark = hark(harkStream, {
									play: false,
									interval: 50,
									threshold: -60,
									history: 100
								});

								peerConsumer.appData.hark = consumerHark;
								peerConsumer.appData.volumeWatcher = new VolumeWatcher({ hark: consumerHark });
							} catch (harkError) {
								logger.warn('peerProduce: hark init failed [peerId: %s, error: %o]', peerId, harkError);
							}
						}

						this.consumers.set(peerConsumer.id, peerConsumer);

						peerConsumer.observer.once('close', () => {
							this.releaseTrackMonitor(peerConsumer.track);
							this.consumers.delete(peerConsumer.id);
							this.consumerCurrentLayers.delete(peerConsumer.id);
							this.consumerPreferredLayers.delete(peerConsumer.id);
						});

						peerConsumer.once('transportclose', () => this.changeConsumer(peerConsumer.id, 'close', false));

						this.emit('consumerCreated', peerConsumer, false, false, true);

						this.updateInboundTrackContexts(peerId);

						this.consumerCreationState.delete(id);

						break;
					}

					case 'peerCloseProducer':
					case 'peerPauseProducer':
					case 'peerResumeProducer': {
						const { producerId } = notification.data;

						const consumer = this.consumers.get(producerId);

						if (!consumer) {
							const consumerCreationState = this.consumerCreationState.get(producerId);

							if (consumerCreationState) {
								if (notification.method === 'peerCloseProducer') consumerCreationState.closed = true;
								if (notification.method === 'peerPauseProducer') consumerCreationState.paused = true;
								if (notification.method === 'peerResumeProducer') consumerCreationState.paused = false;

								return;
							}

							throw new Error('consumer not found');
						}

						this.changeConsumer(producerId, changeEvent[notification.method] as MediaChange, false);

						break;
					}

					case 'pausePeerConsumer':
					case 'resumePeerConsumer': {
						// const { consumerId } = notification.data;

						// TODO: Implement this

						break;
					}

					case 'newConsumer': {
						const {
							peerId,
							producerId,
							id,
							kind,
							rtpParameters,
							appData,
							producerPaused,
							paused
						} = notification.data;

						if (!this.recvTransport)
							throw new Error('Consumer can not be created without recvTransport');

						const source = appData.source as ProducerSource;

						let streamId: string;

						if (source === 'mic' || source === 'webcam') {
							streamId = `${peerId}-main`;
						} else if (source === 'screen' || source === 'screenaudio') {
							streamId = `${peerId}-screen`;
						} else {
							streamId = `${peerId}-${kind}`;
						}

						this.consumerCreationState.set(id, { paused: producerPaused, closed: false });

						let consumer: Consumer | undefined;

						try {
							consumer = await this.recvTransport.consume({
								id,
								producerId,
								streamId,
								kind,
								rtpParameters,
								appData: {
									...appData,
									peerId,
									producerPaused,
									producerId,
								},
							});
						} catch (consumeError) {
							logger.warn('newConsumer: consume() failed, retrying [peerId: %s, producerId: %s, kind: %s, error: %o]', peerId, producerId, kind, consumeError);

							try {
								await new Promise<void>((resolve) => setTimeout(resolve, 500));

								consumer = await this.recvTransport.consume({
									id,
									producerId,
									streamId,
									kind,
									rtpParameters,
									appData: {
										...appData,
										peerId,
										producerPaused,
										producerId,
									},
								});
							} catch (retryError) {
								logger.error('newConsumer: consume() failed after retry [peerId: %s, producerId: %s, kind: %s, error: %o]', peerId, producerId, kind, retryError);
							}
						}

						if (!consumer) {
							this.consumerCreationState.delete(id);

							break;
						}

						// E2EE: decrypt this remote stream before it reaches the decoder (no-op when E2EE is off).
						void this.e2eeService?.protectReceiver(consumer.rtpReceiver, rtpParameters?.codecs?.[0]?.mimeType);

						const {
							paused: consumerPaused,
							closed,
						} = this.consumerCreationState.get(id) || {
							paused: producerPaused,
							closed: false,
						};

						consumer.appData.producerPaused = consumerPaused;

						if (closed) {
							this.consumerCreationState.delete(id);
							consumer.close();

							return;
						}

						if (kind === 'audio') {
							try {
								const { track } = consumer;
								const harkStream = new MediaStream();

								harkStream.addTrack(track);

								const consumerHark = hark(harkStream, {
									play: false,
									interval: 50,
									threshold: -60,
									history: 100
								});

								consumer.appData.hark = consumerHark;
								consumer.appData.volumeWatcher = new VolumeWatcher({ hark: consumerHark });
							} catch (harkError) {
								logger.warn('newConsumer: hark init failed [peerId: %s, error: %o]', peerId, harkError);
							}
						} else {
							const resolutionWatcher = new ResolutionWatcher();

							let lastSpatialLayer = 2;

							resolutionWatcher.on('newResolution', (resolution) => {
								// Spatial layer is chosen by rendered width in screen pixels (CSS width times the pixel ratio,
								// at most 2) using fixed thresholds; temporal layer is
								// always set to the highest index (2). Both values may exceed the actual max layers
								// for this consumer (e.g. SVC L2T2 has max SL=1, TL=1). mediasoup silently clamps
								// out-of-range requests to the available maximum, so the effective result is always
								// the highest layer that matches the rendered size — correct quality without needing
								// to know the exact layer counts per consumer.
								const spatialLayer = preferredSpatialLayer(resolution.width, window.devicePixelRatio);
								const temporalLayer = 2;

								if (spatialLayer === lastSpatialLayer)
									return;

								lastSpatialLayer = spatialLayer;

								this.consumerPreferredLayers.set(consumer.id, { spatialLayer, temporalLayer });
								this.signalingService.notify('setConsumerPreferredLayers', { consumerId: consumer.id, spatialLayer, temporalLayer });
								this.monitor?.setInboundTrackContext(consumer.track.id, { presentedResolution: { width: resolution.width, height: resolution.height } });
							});

							consumer.appData.resolutionWatcher = resolutionWatcher;
						}

						this.consumers.set(consumer.id, consumer);

						consumer.observer.once('close', () => {
							this.releaseTrackMonitor(consumer.track);
							this.consumers.delete(consumer.id);
							this.consumerCurrentLayers.delete(consumer.id);
							this.consumerPreferredLayers.delete(consumer.id);
						});

						consumer.once('transportclose', () => this.changeConsumer(consumer.id, 'close', false));

						logger.debug({
							consumerId: consumer.id,
							peerId,
							kind,
							producerId,
							source,
							producerPaused: consumer.appData.producerPaused,
							paused,
						}, 'MediaService: newConsumer created');

						// The media node creates video consumers paused (see consumerMiddleware
						// `paused: producer.kind === 'video'`) so that off-screen videos cost no
						// bandwidth until the client explicitly resumes them. Do NOT resume here:
						// that would start RTP for every video regardless of visibility and defeat
						// the lastN / spotlight optimization. The mediaMiddleware spotlight diff is
						// the single owner of resume/pause and will resume this consumer if (and
						// only if) its peer is within the visible spotlight window.

						this.emit('consumerCreated', consumer, paused, consumerPaused, false);

						this.updateInboundTrackContexts(peerId);

						this.consumerCreationState.delete(id);

						break;
					}

					case 'newDataConsumer': {
						const {
							peerId,
							dataProducerId,
							id,
							sctpStreamParameters,
							label,
							protocol,
							appData,
						} = notification.data;

						if (!this.recvTransport)
							throw new Error('DataConsumer can not be created without recvTransport');

						const dataConsumer = await this.recvTransport.consumeData({
							id,
							dataProducerId,
							sctpStreamParameters,
							label,
							protocol,
							appData: {
								...appData,
								peerId,
								producerId: dataProducerId,
							},
						});

						this.dataConsumers.set(dataConsumer.id, dataConsumer);
						dataConsumer.observer.once('close', () => this.dataConsumers.delete(dataConsumer.id));
						dataConsumer.once('transportclose', () => this.closeDataConsumer(dataConsumer.id, false));

						// Opening a message is asynchronous, so they are handled one at a time to keep the
						// interim results of one utterance in the order they were sent.
						let reading = Promise.resolve();

						dataConsumer.on('message', (message) => {
							reading = reading.catch(() => undefined).then(async () => {
								const text = await this.readDataMessage(message, peerId);

								if (text === undefined) return;

								const { method, data } = JSON.parse(text);

								switch (method) {
									case 'transcript': {
										const { transcript, id: transcriptionId, done } = data;

										this.emit('transcript', { id: transcriptionId, transcript, peerId, done });

										break;
									}

									default: {
										logger.warn('unknown dataConsumer method "%s"', method);
									}
								}
							});

							reading.catch((error) => logger.warn('dataConsumer message not handled [peerId:%s, error:%o]', peerId, error));
						});

						this.emit('dataConsumerCreated', dataConsumer);

						break;
					}

					case 'consumerPaused':
					case 'consumerResumed':
					case 'consumerClosed': {
						const { consumerId } = notification.data;

						const consumer = this.consumers.get(consumerId);

						if (!consumer) {
							const consumerCreationState = this.consumerCreationState.get(consumerId);

							if (consumerCreationState) {
								if (notification.method === 'consumerClosed') consumerCreationState.closed = true;
								if (notification.method === 'consumerPaused') consumerCreationState.paused = true;
								if (notification.method === 'consumerResumed') consumerCreationState.paused = false;

								logger.debug({
									method: notification.method,
									consumerId,
									paused: consumerCreationState.paused,
									closed: consumerCreationState.closed
								}, 'MediaService: pending consumer state update (no consumer yet)');

								return;
							}

							logger.warn({
								method: notification.method,
								consumerId
							}, 'MediaService: consumer state notification for unknown consumer and no pending state');

							return;
						}

						logger.debug({
							method: notification.method,
							consumerId,
							peerId: consumer.appData.peerId,
							kind: consumer.kind,
							producerId: consumer.appData.producerId,
							producerPaused: consumer.appData.producerPaused
						}, 'MediaService: consumer state notification');

						this.changeConsumer(consumerId, changeEvent[notification.method] as MediaChange, false);

						break;
					}

					case 'dataConsumerClosed': {
						const { dataConsumerId } = notification.data;

						this.closeDataConsumer(dataConsumerId, false);

						break;
					}

					case 'consumerScore': {
						const { consumerId, score: { score } } = notification.data;

						this.emit('consumerScore', consumerId, score);

						break;
					}

					case 'consumerLayersChanged': {
						const { consumerId, spatialLayer, temporalLayer } = notification.data;

						logger.debug('consumerLayersChanged consumerId=%s spatialLayer=%s temporalLayer=%s', consumerId, spatialLayer, temporalLayer);
						this.consumerCurrentLayers.set(consumerId, { spatialLayer, temporalLayer });

						break;
					}

					case 'transportClosed': {
						const { transportId } = notification.data;

						if (this.sendTransport?.id === transportId) {
							this.sendTransport?.close();
							this.sendTransport = undefined;
						} else if (this.recvTransport?.id === transportId) {
							this.recvTransport?.close();
							this.recvTransport = undefined;
						}

						break;
					}

					case 'lostMediaServer': {
						this.close();
						this.reset();
						this.emit('lostMediaServer');

						break;
					}

					case 'noMediaServer': {
						logger.error('no media server available');
						this.emit('noMediaServer');

						break;
					}
				}
			} catch (error) {
				logger.error('error on signalService "notification" event [error:%o]', error);
			}
		});
	}

	get mediaCapabilities(): MediaCapabilities | undefined {
		if (!this.mediasoup) return;

		return {
			canSendMic: this.mediasoup.canProduce('audio'),
			canSendWebcam: this.mediasoup.canProduce('video'),
		};
	}

	get localCapabilities(): LocalCapabilities {
		return {
			canShareScreen: Boolean(navigator.mediaDevices.getDisplayMedia),
			canRecord: Boolean(MediaRecorder) && Boolean(navigator.mediaDevices.getDisplayMedia),
			canTranscribe: Boolean(window.webkitSpeechRecognition) && edumeetConfig.transcriptionEnabled,
		};
	}

	get recvRtpCapabilities(): RtpCapabilities | undefined {
		return this.mediasoup?.recvRtpCapabilities;
	}

	get sendRtpCapabilities(): RtpCapabilities | undefined {
		return this.mediasoup?.sendRtpCapabilities;
	}

	public changeConsumer(consumerId: string, change: MediaChange, local = true): void {
		logger.debug(`${change}Consumer [consumerId: %s, local: %s]`, consumerId, local);

		const consumer = this.consumers.get(consumerId);

		if (!consumer) return logger.warn('consumer not found');

		if (local) {
			if (consumer.appData.peerConsumer) {
				this.signalingService.notify(`${change}PeerConsumer`, { consumerId: consumer.id });
			} else {
				this.signalingService.notify(`${change}Consumer`, { consumerId: consumer.id });
			}
		} else {
			logger.debug({
				consumerId,
				change,
				peerId: consumer.appData.peerId,
				kind: consumer.kind,
				producerId: consumer.appData.producerId,
				oldProducerPaused: consumer.appData.producerPaused
			}, 'MediaService: remote consumer change');

			this.emit(`consumer${changeEvent[change]}`, consumer);
		}

		if (change === 'close') {
			consumer?.[`${change}`]();

			return;
		}

		if (local) {
			consumer?.[`${change}`]();

			this.monitor?.setInboundTrackContext(consumer.track.id, { paused: change === 'pause' });
		} else {
			const producerPaused = change === 'pause';

			consumer.appData.producerPaused = producerPaused;

			this.monitor?.setInboundTrackContext(consumer.track.id, { remoteOutboundTrackPaused: producerPaused });

			logger.debug({
				consumerId,
				change,
				newProducerPaused: consumer.appData.producerPaused
			}, 'MediaService: updated producerPaused flag');
		}
	}

	/**
	 * Feeds the client monitor the context it cannot discover on its own for the
	 * inbound tracks of one peer: whether a track is a camera or a screen share,
	 * and which video track an audio track belongs to (needed for A/V desync
	 * detection).
	 */
	private updateInboundTrackContexts(peerId: string): void {
		const monitor = this.monitor;

		if (!monitor) return;

		const sourceOf = (consumer: Consumer | PeerConsumer): ProducerSource | undefined =>
			consumer.appData.source as ProducerSource | undefined;
		const peerConsumers = Array.from(this.consumers.values())
			.filter((consumer) => (consumer.appData.peerId as string | undefined) === peerId);
		const cameraVideo = peerConsumers.find((consumer) => sourceOf(consumer) === 'webcam');
		const screenVideo = peerConsumers.find((consumer) => sourceOf(consumer) === 'screen');

		for (const consumer of peerConsumers) {
			const source = sourceOf(consumer);
			const isScreenShare = source === 'screen' || source === 'screenaudio';
			const linkedVideo = isScreenShare ? screenVideo : cameraVideo;

			monitor.setInboundTrackContext(consumer.track.id, {
				contentType: isScreenShare ? 'screenshare' : 'camera',
				paused: consumer.paused,
				remoteOutboundTrackPaused: Boolean(consumer.appData.producerPaused),
				videoTag: this.largestInboundVideoElement(consumer.track.id),
				...(consumer.kind === 'audio' && linkedVideo
					? { linkedVideoTrackId: linkedVideo.track.id }
					: {}),
			});
		}
	}

	public addInboundVideoElement(track: MediaStreamTrack, element: HTMLVideoElement): void {
		const elements = this.inboundVideoElements.get(track.id) ?? [];

		if (!elements.includes(element)) elements.push(element);
		this.inboundVideoElements.set(track.id, elements);
		this.monitor?.setInboundTrackContext(track.id, { videoTag: this.largestInboundVideoElement(track.id) });
	}

	public removeInboundVideoElement(track: MediaStreamTrack, element: HTMLVideoElement): void {
		const elements = (this.inboundVideoElements.get(track.id) ?? []).filter((known) => known !== element);

		if (elements.length) this.inboundVideoElements.set(track.id, elements);
		else this.inboundVideoElements.delete(track.id);

		// An ended track never gets a monitor again; writing its context would only
		// park an entry in the monitor's pending map for good.
		if (track.readyState !== 'live' && !this.monitor?.getInboundTrackMonitor(track.id)) return;

		this.monitor?.setInboundTrackContext(track.id, { videoTag: this.largestInboundVideoElement(track.id) });
	}

	/**
	 * mediasoup-client closes a consumer with track.stop(), which never fires the
	 * 'ended' event client-monitor-js listens for to drop a track monitor. Since
	 * 4.9.1 its detectors go quiet once the track is no longer live, but the
	 * monitor itself stays until the browser stops reporting the track's stats:
	 * a round later, or for the whole call when the consumer held the first
	 * m-section, which mediasoup-client only disables. Firing the event runs the
	 * library's own cleanup at once.
	 */
	private releaseTrackMonitor(track: MediaStreamTrack): void {
		this.inboundVideoElements.delete(track.id);

		if (!this.monitor) return;

		track.dispatchEvent(new Event('ended'));
	}

	private largestInboundVideoElement(trackId: string): HTMLVideoElement | undefined {
		let largest: HTMLVideoElement | undefined;

		for (const element of this.inboundVideoElements.get(trackId) ?? []) {
			if (!largest || element.clientWidth * element.clientHeight >= largest.clientWidth * largest.clientHeight)
				largest = element;
		}

		return largest;
	}

	public setMonitorAttachments(attachments: Record<string, unknown>): void {
		if (!this.monitor) return;

		const masked = 'displayName' in attachments
			? { ...attachments, displayName: obfuscateDisplayNameForMonitoring(attachments.displayName as string | undefined) }
			: attachments;

		this.monitor.attachments = { ...this.monitor.attachments, ...masked };
	}

	// In an end-to-end encrypted room a message that is not sealed did not come from a member's
	// client, so it is dropped rather than shown. Outside one only text is expected.
	private async readDataMessage(message: unknown, peerId: string): Promise<string | undefined> {
		if (!this.e2eeService?.enabled) return typeof message === 'string' ? message : undefined;

		if (typeof message === 'string') {
			logger.warn('unencrypted data message in an end-to-end encrypted room, dropped [peerId:%s]', peerId);

			return undefined;
		}

		let bytes: Uint8Array<ArrayBuffer> | undefined;

		if (message instanceof ArrayBuffer) bytes = new Uint8Array(message);
		else if (message instanceof Blob) bytes = new Uint8Array(await message.arrayBuffer());
		else if (ArrayBuffer.isView(message)) bytes = new Uint8Array(message.buffer as ArrayBuffer, message.byteOffset, message.byteLength);

		if (!bytes) return undefined;

		const opened = await this.e2eeService.openMessage(bytes);

		return opened && new TextDecoder().decode(opened);
	}

	public closeDataConsumer(dataConsumerId: string, local = true): void {
		logger.debug('closeDataConsumer [dataConsumerId:%s]', dataConsumerId);

		const dataConsumer = this.dataConsumers.get(dataConsumerId);

		if (local && dataConsumer) {
			this.signalingService.notify('closeDataConsumer', { dataConsumerId: dataConsumer.id });
		}

		if (!local) this.emit('dataConsumerClosed', dataConsumer);

		dataConsumer?.close();
	}

	public closeDataProducer(dataProducerId: string, local = true): void {
		logger.debug('closeDataProducer [dataProducerId:%s]', dataProducerId);

		const dataProducer = this.dataProducers.get(dataProducerId);

		if (local && dataProducer) {
			this.signalingService.notify('closeDataProducer', { dataProducerId: dataProducer.id });
		}

		dataProducer?.close();
	}

	// The room server repeats mediaConfiguration when no answer came within 3 seconds. Each repeat used to start a
	// load of its own, and on a slow device every answer then came too late, so all requests share one load.
	private receiveRouterRtpCapabilities(routerRtpCapabilities: RtpCapabilities): Promise<Device> {
		logger.debug('receiveRouterRtpCapabilities()');

		if (!this.deviceLoad) {
			const load = this.loadDevice(routerRtpCapabilities);

			this.deviceLoad = load;
			load.catch(() => {
				if (this.deviceLoad === load) this.deviceLoad = undefined;
			});
		}

		return this.deviceLoad;
	}

	private async loadDevice(routerRtpCapabilities: RtpCapabilities): Promise<Device> {
		if (!this.mediasoup) {
			const MediaSoup = await import('mediasoup-client');

			this.mediasoup = new MediaSoup.Device();
			this.monitor?.addSource(this.mediasoup);
		}

		if (!this.mediasoup.loaded) await this.mediasoup.load({ routerRtpCapabilities });

		return this.mediasoup;
	}

	public async createTransports(): Promise<void> {
		await this.mediaReady;

		this.sendTransport = await this.createTransport('createSendTransport');
		this.recvTransport = await this.createTransport('createRecvTransport');
		this.resolveTransportsReady();

		this.startObserverSampling().catch((error) =>
			logger.error('error starting observer sampling [error:%o]', error)
		);
	}

	private async startObserverSampling(): Promise<void> {
		if (!this.monitor) return;
		if (!this.monitor.config.samplingPeriodInMs) return;

		logger.debug('startObserverSampling()');

		const dataProducer = await this.produceData({
			label: 'observertc-samples',
			ordered: false,
			maxRetransmits: 0,
		});

		const onSample = ({ sample }: ClientMonitorEvents['sample-created'][0]) => {
			if (dataProducer.closed) return;

			try {
				dataProducer.send(JSON.stringify(sample));
			} catch (error) {
				logger.error('startObserverSampling() | error sending sample [error:%o]', error);
			}
		};

		this.monitor.on('sample-created', onSample);

		dataProducer.observer.once('close', () => {
			this.monitor?.off('sample-created', onSample);
		});
	}

	private async createTransport(creator: 'createSendTransport' | 'createRecvTransport'): Promise<Transport> {
		if (!this.mediasoup) throw new Error('mediasoup not initialized');

		const {
			id,
			iceParameters,
			iceCandidates,
			dtlsParameters,
			sctpParameters,
		} = await this.signalingService.sendRequest('createWebRtcTransport', {
			forceTcp: false,
			producing: creator === 'createSendTransport',
			consuming: creator === 'createRecvTransport',
			enableSctp: true,
		});

		const transport = this.mediasoup[creator]({
			id,
			iceParameters,
			iceCandidates,
			dtlsParameters,
			sctpParameters,
			iceServers: this.iceServers,
			// Chrome gates its encoded-transform pipeline on this RTCConfiguration flag; without it a
			// transform attaches and is then never fed, so media would go out unencrypted. It is set
			// ONLY when E2EE is on for this room: with the flag on and no transform attached Chrome
			// still builds the pipeline, nothing consumes it, and no media flows at all. E2EE is
			// resolved at roomReady, before the transports are created, so this is known by now.
			...(this.e2eeService?.enabled
				? { additionalSettings: { encodedInsertableStreams: true } as Partial<RTCConfiguration> }
				: {}),
		});

		if (creator === 'createSendTransport') {
			// The E2EE watchdog measures from here, not from when the transform attached: no frame can
			// reach the transform before the transport is connected.
			transport.on('connectionstatechange', (connectionState) => {
				if (connectionState === 'connected') this.e2eeService?.notifyMediaFlowPossible();
			});
		}

		// eslint-disable-next-line no-shadow
		transport.on('connect', ({ dtlsParameters }, callback, errback) => {
			if (!transport) return;

			this.signalingService.sendRequest('connectWebRtcTransport', {
				transportId: transport.id,
				dtlsParameters,
			})
				.then(callback)
				.catch(errback);
		});

		transport.on('produce', async ({ kind, rtpParameters, appData }, callback, errback) => {
			if (!transport) return;

			this.signalingService.sendRequest('produce', {
				transportId: transport.id,
				kind,
				rtpParameters,
				appData,
			})
				.then(callback)
				.catch(errback);
		});

		transport.on('producedata', async (
			{
				sctpStreamParameters,
				label,
				protocol,
				appData
			},
			callback,
			errback
		) => {
			if (!transport) return;

			this.signalingService.sendRequest('produceData', {
				transportId: transport.id,
				sctpStreamParameters,
				label,
				protocol,
				appData,
			})
				.then(callback)
				.catch(errback);
		});

		return transport;
	}

	public getPeerDevice(peerId: string): PeerDevice {
		let p2pDevice = this.peerDevices.get(peerId);

		if (!p2pDevice) {
			p2pDevice = new PeerDevice();

			this.peerDevices.set(peerId, p2pDevice);

			(async () => {
				const rtpCapabilities = await p2pDevice.getRtpCapabilities();

				this.signalingService.notify('peerLoad', { peerId, rtpCapabilities });
			})();
		}

		return p2pDevice;
	}

	public async getPeerTransport(peerId: string, direction: 'recv' | 'send'): Promise<PeerTransport> {
		const map = direction === 'recv' ? this.peerRecvTransports : this.peerSendTransports;

		let peerTransport = map.get(peerId);

		if (!peerTransport) {
			peerTransport = (async () => {
				const p2pDevice = this.getPeerDevice(peerId);

				await p2pDevice.ready;
				await this.mediaReady;

				let transport;

				if (direction === 'recv') {
					transport = p2pDevice.createRecvTransport({ iceServers: this.iceServers });
				} else {
					transport = p2pDevice.createSendTransport({ iceServers: this.iceServers });
				}

				const monitor = this.monitor;

				if (monitor) {
					const { pc } = transport.handler;

					monitor.addSource(pc);
					transport.observer.once('close', () => monitor.removeSource(pc));
				}

				transport.on('icecandidate', (candidate) => {
					this.signalingService.notify('candidate', {
						peerId,
						candidate,
						direction,
					});
				});

				transport.on('connect', ({ dtlsParameters, iceParameters }, callback, errback) => {
					this.signalingService.sendRequest('peerConnect', {
						peerId,
						dtlsParameters,
						iceParameters,
						direction
					})
						.then(callback)
						.catch(errback);
				});

				transport.on('produce', ({ id, kind, rtpParameters, appData }) => {
					this.signalingService.notify('peerProduce', {
						id,
						peerId,
						kind,
						rtpParameters,
						appData,
					});
				});

				return transport;
			})();

			map.set(peerId, peerTransport);
		}

		return peerTransport;
	}

	public async produceData(options: DataProducerOptions): Promise<DataProducer> {
		await this.transportsReady;

		if (!this.sendTransport) throw new Error('Send transport not ready');

		const dataProducer = await this.sendTransport.produceData(options);

		this.dataProducers.set(dataProducer.id, dataProducer);
		dataProducer.observer.once('close', () => this.dataProducers.delete(dataProducer.id));

		return dataProducer;
	}

	public async startTranscription(): Promise<void> {
		if (!window.webkitSpeechRecognition) return logger.warn('startTranscription() | SpeechRecognition not supported');
		if (this.speechRecognitionRunning) return logger.warn('startTranscription() | SpeechRecognition already started');

		const dataProducer = await this.produceData({
			ordered: false,
			maxPacketLifeTime: 3000,
			label: 'transcription',
		});

		this.transcriptionProducer = dataProducer;
		this.speechRecognition = new window.webkitSpeechRecognition();

		this.speechRecognition.continuous = true;
		this.speechRecognition.interimResults = true;

		let transcriptId = Math.round(Math.random() * 10000000);
		// Sealing is asynchronous, so sends are chained to keep the interim results of one utterance
		// in the order they were produced.
		let sending = Promise.resolve();
		const send = (payload: string): Promise<void> => {
			sending = sending.catch(() => undefined).then(async () => {
				if (dataProducer.closed) return;
				if (!this.e2eeService?.enabled) return dataProducer.send(payload);

				const sealed = await this.e2eeService.sealMessage(new TextEncoder().encode(payload));

				if (!sealed) return logger.warn('transcript dropped, there is no key to encrypt it with yet');
				if (dataProducer.closed) return;

				dataProducer.send(sealed);
			});

			return sending;
		};

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		this.speechRecognition.onresult = (event: any) => {
			logger.debug('speech "onresult" [event:%o]', event);

			let isFinal = false;
			let speechResult = '';

			for (let i = event.resultIndex; i < event.results.length; i++) {
				if (event.results[i].isFinal)
					isFinal = true;

				speechResult += event.results[i][0].transcript;
			}

			const data = JSON.stringify({
				method: 'transcript',
				data: {
					id: transcriptId,
					transcript: speechResult,
					done: isFinal
				}
			});

			send(data).catch((error) => logger.error('dataProducer error sending message [error:%o]', error));

			if (isFinal) { // We want to send the transcript now
				logger.debug('speech final result [transcript:%s]', speechResult);

				transcriptId = Math.round(Math.random() * 10000000);
			} else
				logger.debug('speech interim result [transcript:%s]', speechResult);
		};

		this.speechRecognition.onend = () => {
			logger.debug('speech "onend"');

			if (this.speechRecognitionRunning)
				this.speechRecognition.start();
		};

		this.speechRecognition.onerror = (event: Event) => {
			logger.error('speech "onerror" [event:%o]', event);

			if (this.speechRecognitionRunning)
				this.speechRecognition.start();
		};

		this.speechRecognitionRunning = true;
		this.speechRecognition.start();

		this.emit('transcriptionStarted');
	}

	public stopTranscription(): void {
		if (!this.speechRecognitionRunning) return logger.debug('stopTranscription() | SpeechRecognition not started');

		this.speechRecognitionRunning = false;
		this.speechRecognition.stop();
		delete this.speechRecognition.onend;
		delete this.speechRecognition.onresult;
		this.speechRecognition = undefined;

		if (this.transcriptionProducer) this.closeDataProducer(this.transcriptionProducer.id, true);
		this.transcriptionProducer = undefined;

		this.emit('transcriptionStopped');
	}
}
