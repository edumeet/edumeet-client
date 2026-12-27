"""Makes the client's model out of the PP-HumanSeg ONNX export: input RGB 0..1 (as the client writes it), output one
channel = person probability. Then onnx2tf turns it into TFLite. See README.md.

  python make_dropin.py portrait_256x144.onnx dropin.onnx
"""
import collections
import sys

import numpy as np
import onnx
from onnx import helper, numpy_helper as nh
from onnxsim import simplify

m = onnx.load(sys.argv[1])
m, ok = simplify(m)
assert ok
g = m.graph
inp, out = g.input[0].name, g.output[0].name

# In front: x * 2 - 1 (the model wants -1..1).
g.initializer.extend([nh.from_array(np.array(2, np.float32), 'pre_scale'), nh.from_array(np.array(-1, np.float32), 'pre_shift')])
for n in g.node:
    for i, name in enumerate(n.input):
        if name == inp:
            n.input[i] = 'pre_out'
g.node.insert(0, helper.make_node('Mul', [inp, 'pre_scale'], ['pre_mul']))
g.node.insert(1, helper.make_node('Add', ['pre_mul', 'pre_shift'], ['pre_out']))

# At the end: keep channel 1 (person) of the softmax.
g.initializer.extend([nh.from_array(np.array([1], np.int64), 'sl_start'), nh.from_array(np.array([2], np.int64), 'sl_end'),
                      nh.from_array(np.array([1], np.int64), 'sl_axis')])
g.node.append(helper.make_node('Slice', [out, 'sl_start', 'sl_end', 'sl_axis'], ['person']))
del g.output[:]
g.output.append(helper.make_tensor_value_info('person', onnx.TensorProto.FLOAT, [1, 1, 144, 256]))
m, ok = simplify(m)
assert ok
onnx.checker.check_model(m)
onnx.save(m, sys.argv[2])
print(collections.Counter(n.op_type for n in m.graph.node).most_common())
