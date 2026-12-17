# Video background: blur and image

A participant can blur what is behind them or put a picture there. The client does this in the browser: a small
neural network marks the person in every camera frame, and the rest of the picture is blurred or replaced. Nothing is
sent to a server for it.

## Two person models

| | PP-HumanSegV2-Lite (preferred) | MediaPipe selfie segmenter (fallback) |
|---|---|---|
| Runs in | LiteRT.js (`@litertjs/core`), CPU, one thread | the client's own TensorFlow Lite build from 2023 |
| Time per frame, 2023 laptop (Ryzen 7 7840U) | about 11 ms | about 4 ms |
| Needs | WebAssembly SIMD | WebAssembly |
| Downloaded when the effect is first switched on | 11 MB runtime (3 MB compressed) + 1.9 MB model | 3 MB runtime (0.8 MB compressed) + 0.25 MB model |
| Weakness | costs about three times the computing time | marks things next to the head (a chair, a cloth, a sheet of paper) as person |

On five test clips, measured against a large offline model, PP-HumanSegV2-Lite marked 0.6% of the picture wrongly as
person where the selfie segmenter marked 4.1%, and missed 0.2% of the person against 1.8%.

Which one runs is decided per camera track, without a setting:

- **The first use on a device:** LiteRT.js is a large download, and the effect does not wait for it. The effect
  starts with the selfie segmenter, as before; the download starts after that and PP-HumanSegV2-Lite takes over when
  it has arrived. From then on LiteRT.js is in the browser's cache, the effect starts with PP-HumanSegV2-Lite and
  the selfie segmenter is not loaded at all. Where the browser does not keep the 11 MB file (Chrome's private
  windows), every visit starts like the first one. So does the first visit after the files on the server have
  changed: the client compares its copy with the server's `ETag` (or `Last-Modified`) before it counts on it.
- **Phones and tablets:** the selfie segmenter, and nothing of LiteRT.js is downloaded. Measured on a flagship
  phone of 2020 (join page, blur), PP-HumanSegV2-Lite took 19% more of the processor in total (41% more for the
  effect itself) and the preview fell from 28 to 24 frames per second.
- **Linux with a touch screen:** the selfie segmenter, and nothing of LiteRT.js is downloaded. Chrome on a large
  Android tablet asks for the desktop site and then looks like a Linux desktop. A Linux laptop with a touch screen
  cannot be told apart from such a tablet, so it keeps the selfie segmenter too.
- **An upright picture** (higher than wide, on any device): the selfie segmenter. The picture is squeezed into the
  model's wide input, and PP-HumanSegV2-Lite then loses shoulders or the whole body.
- **No WebAssembly SIMD** (browsers from before about 2021, Safari before 16.4): the selfie segmenter. Nothing of
  LiteRT.js is downloaded.
- **LiteRT.js or the model cannot be loaded** (blocked download, a page that is older than the server's files): the
  selfie segmenter. The effect waits at most 3 seconds for LiteRT.js from the cache, then it starts with the selfie
  segmenter, and PP-HumanSegV2-Lite takes over if it still arrives.
- **The model fails while it runs:** the selfie segmenter. Until it is loaded, and if it cannot be loaded either,
  the whole picture is blurred or replaced: no frozen picture, and the room is not shown.
- **The machine is too slow:** the client measures the model while it runs. When
  PP-HumanSegV2-Lite takes more than 20 ms per frame on average for two stretches of 90 frames in a row (6 seconds
  at 30 frames per second), the track changes to the selfie segmenter, and the page stays with the selfie
  segmenter until it is loaded again. A lower frame rate is worse than a rougher mask. Chrome runs WebAssembly
  about twice as slow while DevTools is open, so this can happen on a developer's machine that is otherwise fast
  enough.

### Choosing the model by hand

For comparing the two models there is a selector in a room under Settings, Advanced, Advanced video settings:
"Person detection of the background effect (for testing)".

- **Automatic** (the default): the rules above.
- **Old model (selfie segmenter):** always, and nothing of LiteRT.js is loaded.
- **New model (PP-HumanSegV2-Lite):** on every device and for every picture shape, and it stays however slow it is.
  It still gives way to the selfie segmenter when it cannot be loaded or fails. On a phone held upright its mask is
  wrong (the face is blurred); that is what the rule for upright pictures is for.

The line below the selector shows which model runs at that moment, its time per frame and, for the selfie
segmenter, why it is the one. The choice is kept in the browser. Its texts are English only.

The client's debug log also says which model runs and how long it takes
(`localStorage.debug = 'edumeet-client:*EffectsService*,edumeet-client:*personSegmenter*'`).

Around the model, both pipelines (WebGL 2, and 2D canvas where WebGL 2 is missing) do the same: the camera picture is
averaged down to 256x144, the mask is steadied over time and reduced to the main person, and its edge is fitted to
the picture.

## For operators

- The build puts LiteRT.js's WebAssembly files into `litert/` (copied from the npm package, see `vite.config.mts`)
  and the models into `model/`. Serve them like the rest of the client. A web server that answers a missing file with
  `index.html` makes LiteRT.js fail to load; the client then uses the selfie segmenter.
- Compress `application/wasm` on the web server or proxy (gzip or Brotli). Without it the first use of the effect
  downloads 11 MB where 3 MB would do.
- No special headers are needed: the model runs on one thread, so the page does not have to be cross-origin isolated.
- nginx makes its `ETag` from a file's time and size, so after every new installation browsers download the
  unchanged 11 MB again, once. The effect does not wait for that (see above).

## Licences

- LiteRT.js: Apache License 2.0, Google LLC.
- PP-HumanSegV2-Lite: Apache License 2.0, PaddlePaddle Authors. See [public/model/README.md](../public/model/README.md)
  and, for how the file was converted, [tools/person-model](../tools/person-model/README.md).
- MediaPipe Selfie Segmentation and TensorFlow Lite: Apache License 2.0, Google LLC.
