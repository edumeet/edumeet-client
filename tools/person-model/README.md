# How the person model file was made

`public/model/pp_humanseg_v2_lite_portrait_256x144.tflite` is PaddleSeg's PP-HumanSegV2-Lite portrait model,
converted for the client. Nothing was retrained; the weights are PaddleSeg's. This directory holds the two scripts of
the conversion so that the file can be made again and checked.

Source (Apache License 2.0, https://github.com/PaddlePaddle/PaddleSeg/tree/release/2.10/contrib/PP-HumanSeg):

    https://paddleseg.bj.bcebos.com/dygraph/pp_humanseg_v2/portrait_pp_humansegv2_lite_256x144_smaller/portrait_pp_humansegv2_lite_256x144_inference_model_with_softmax.zip
    sha256 of model.pdiparams: 9f0dec9caaf3c105f47476cd9a8069ecc662210f69bb69161ae8a270c914aafa

Steps, with the versions used in December 2026:

1. **Fixed input size.** paddle2onnx cannot export the model's adaptive pooling with a free input size.
   `FLAGS_enable_pir_api=0 python fix_paddle_shape.py <model dir> fixed 1,3,144,256` (paddlepaddle 3.3.1) writes a
   copy with the input fixed to 1x3x144x256.
2. **To ONNX.** `paddle2onnx --model_dir fixed --model_filename model.pdmodel --params_filename model.pdiparams
   --save_file portrait_256x144.onnx --opset_version 13` (paddle2onnx 1.0.6; 2.1 fails on this model).
3. **The client's input and output.** `python make_dropin.py portrait_256x144.onnx dropin.onnx` (onnx 1.19.1,
   onnxsim 0.4.36) puts `x * 2 - 1` in front, because the client hands over red, green and blue in 0..1 and the model
   wants -1..1, and keeps only the "person" channel of the softmax at the end.
4. **To TFLite.** `onnx2tf -i dropin.onnx -o tflite -n` (onnx2tf 1.29.24, tensorflow 2.19.0) writes
   `dropin_float32.tflite` and `dropin_float16.tflite`. The client ships the float16 file: half the size (1.9 MB), the
   same speed, and on five test clips the same wrong and missed area as the original to three decimals.

Checked: the ONNX export gives the same output as Paddle (largest difference 4e-6), the float32 TFLite file the same
as the ONNX export (4e-6), the float16 file differs by at most 0.016 in the person probability, which moves 0.008% of
the mask's pixels across 0.5. Running step 3 again gives the same weights and the same output; the order of the nodes
in the file can differ.

`public/model/selfie_segmenter_landscape.tflite` is MediaPipe's file, unchanged.
