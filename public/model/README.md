# Person models for the video background

Both files find the person in the camera picture (256x144, one probability per pixel).

## pp_humanseg_v2_lite_portrait_256x144.tflite

PP-HumanSegV2-Lite, portrait, from PaddleSeg, converted to TFLite for eduMEET.

- Copyright (c) PaddlePaddle Authors
- Licensed under the Apache License, Version 2.0: http://www.apache.org/licenses/LICENSE-2.0
- Source: https://github.com/PaddlePaddle/PaddleSeg/tree/release/2.10/contrib/PP-HumanSeg
- Changes: converted from the Paddle inference model to TFLite with float16 weights; the scaling of the input
  (0..1 to -1..1) is built in and only the "person" output is kept. The weights are PaddleSeg's. The steps are in
  `tools/person-model/` of the eduMEET client repository.

## selfie_segmenter_landscape.tflite

MediaPipe Selfie Segmentation (landscape), unchanged.

- Copyright 2021 Google LLC.
- Licensed under the Apache License, Version 2.0.
- Model card: https://storage.googleapis.com/mediapipe-assets/Model%20Card%20MediaPipe%20Selfie%20Segmentation.pdf
