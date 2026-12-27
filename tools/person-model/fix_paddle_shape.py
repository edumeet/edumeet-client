"""Writes a copy of a Paddle inference model with a fixed input shape (paddle2onnx needs it for adaptive pooling).
After Paddle2ONNX tools/paddle/infer_paddle_model_shape.py. Run with FLAGS_enable_pir_api=0."""
import sys
import paddle
import paddle.base as base

src, dst, shape = sys.argv[1], sys.argv[2], [int(v) for v in sys.argv[3].split(',')]
paddle.enable_static()
exe = paddle.static.Executor(paddle.CPUPlace())
prog, feeds, fetches = paddle.static.io.load_inference_model(src + '/model', exe)
block = prog.global_block()
block.var(feeds[0]).desc.set_shape(shape)
for i in range(len(block.ops)):
    if block.ops[i].type in ('feed', 'fetch'):
        continue
    block.ops[i].desc.infer_shape(block.desc)
feed_vars = [block.var(n) for n in feeds]
paddle.static.io.save_inference_model(dst + '/model', feed_vars, fetches, exe, program=prog)
print('saved', dst, feeds, shape)
