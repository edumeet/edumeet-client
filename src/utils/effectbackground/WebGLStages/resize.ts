import {
	compileShader,
	createMipmapSampler,
	createPiplelineStageProgram,
	createTexture,
	readPixelsAsync,
} from '../helpers/WebGL';
import { WebGLWorker } from '../helpers/WebGLWorker';
import { shaderSources } from '../shaderSources';

export function buildResizingStage(
	worker: WebGLWorker,
	gl: WebGL2RenderingContext,
	vertexShader: WebGLShader,
	positionBuffer: WebGLBuffer,
	texCoordBuffer: WebGLBuffer,
	source: {
    width: number,
    height: number
  }
) {

	const outputWidth = source.width;
	const outputHeight = source.height;
	const outputPixelCount = outputWidth * outputHeight;

	const fragmentShader = compileShader(
		gl,
		gl.FRAGMENT_SHADER,
		shaderSources.resizeFragment
	);
	const program = createPiplelineStageProgram(
		gl,
		vertexShader,
		fragmentShader,
		positionBuffer,
		texCoordBuffer
	);
	const inputFrameLocation = gl.getUniformLocation(program, 'u_inputFrame');
	const outputTexture = createTexture(gl, gl.RGBA8, outputWidth, outputHeight);
	// The model sees a 256x144 copy: average the camera's pixels for it, or its noise and fine patterns reach the model
	// as one pixel in five (at 1280x720) and the person mask jitters with them.
	const inputFrameSampler = createMipmapSampler(gl);

	const frameBuffer = gl.createFramebuffer();

	gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer);
	gl.framebufferTexture2D(
		gl.FRAMEBUFFER,
		gl.COLOR_ATTACHMENT0,
		gl.TEXTURE_2D,
		outputTexture,
		0
	);
	const outputPixels = new Uint8Array(outputPixelCount * 4);

	gl.useProgram(program);
	gl.uniform1i(inputFrameLocation, 0);

	// Draws the camera picture at the model's size and returns its pixels (RGBA).
	async function render(): Promise<Uint8Array> {
		gl.viewport(0, 0, outputWidth, outputHeight);
		gl.useProgram(program);
		gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer);
		gl.bindSampler(0, inputFrameSampler);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		gl.bindSampler(0, null);

		const readPixelsPromise = readPixelsAsync(
			worker,
			gl,
			0,
			0,
			outputWidth,
			outputHeight,
			gl.RGBA,
			gl.UNSIGNED_BYTE,
			outputPixels
		);

		await readPixelsPromise;

		return outputPixels;
	}

	function cleanUp() {
		gl.deleteSampler(inputFrameSampler);
		gl.deleteFramebuffer(frameBuffer);
		gl.deleteTexture(outputTexture);
		gl.deleteProgram(program);
		gl.deleteShader(fragmentShader);
	}

	return { render, cleanUp };
}