# Optional: real disease detection (MobileNetV2)
1. Train MobileNetV2 (transfer learning, e.g. PlantVillage) in Keras, 224x224 input, preprocessing scaled to [-1, 1].
2. Export to ONNX (`python -m tf2onnx.convert --saved-model <dir> --output mobilenetv2.onnx`).
3. Put `mobilenetv2.onnx` and `labels.txt` (one class name per line, in training order) in this folder.
4. Build with ONNX Runtime: `cmake -B build -DUSE_ONNX=ON -DONNXRUNTIME_DIR=/path/to/onnxruntime && cmake --build build`
Training is a one-time offline step; the server itself stays 100% C++.
