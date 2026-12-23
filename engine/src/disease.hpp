// Module 2: plant disease detection from a leaf image.
//  * Build with -DUSE_ONNX and place a MobileNetV2 model at model/mobilenetv2.onnx (+ model/labels.txt)
//    -> real deep-learning inference through ONNX Runtime's C++ API.
//  * Without it, a transparent colour-analysis demo mode runs (clearly flagged in the response).
#pragma once
#define STB_IMAGE_IMPLEMENTATION
#define STBI_ONLY_JPEG
#define STBI_ONLY_PNG
#define STBI_ONLY_BMP
#include <algorithm>
#include <cmath>
#include <fstream>
#include <map>
#include <string>
#include <vector>
#include "stb_image.h"
#ifdef USE_ONNX
#include <onnxruntime_cxx_api.h>
#endif

namespace disease {
struct Info { std::string desc; std::vector<std::string> treatment; };
inline const std::map<std::string, Info>& infoTable() {
  static const std::map<std::string, Info> t = {
      {"Healthy", {"The leaf looks healthy with no visible disease symptoms.",
                   {"Keep regular watering and balanced nutrition.", "Continue routine monitoring every few days."}}},
      {"Early Blight", {"Fungal disease (Alternaria) causing brown spots with concentric rings on older leaves.",
                   {"Remove and destroy affected leaves.", "Spray a copper-based or mancozeb fungicide as per label.", "Avoid overhead irrigation; rotate crops."}}},
      {"Late Blight", {"Water-soaked dark lesions that spread fast in cool, humid weather (Phytophthora).",
                   {"Remove infected plants immediately.", "Apply a recommended fungicide (e.g. metalaxyl-based) as per label.", "Improve air flow and avoid leaf wetness."}}},
      {"Bacterial Spot", {"Small dark spots, often with a yellow halo, caused by bacteria.",
                   {"Use disease-free seed and resistant varieties.", "Copper sprays can slow spread.", "Avoid working in wet fields."}}},
      {"Powdery Mildew", {"White/grey powdery fungal growth on the leaf surface.",
                   {"Spray sulphur-based or recommended fungicide.", "Prune crowded growth for air circulation.", "Avoid excess nitrogen."}}},
      {"Yellow Leaf / Chlorosis", {"Yellowing leaves from viral infection (e.g. leaf curl) or nutrient deficiency.",
                   {"Check soil nutrients (N, Fe, Mg) with a soil test.", "Control whiteflies/aphids if a virus is suspected.", "Remove severely affected plants."}}}};
  return t;
}

struct Result { std::string label, mode, note; double conf; Info info; std::vector<std::pair<std::string, double>> top; };

inline void hsv(double r, double g, double b, double& h, double& s, double& v) {
  double mx = std::max({r, g, b}), mn = std::min({r, g, b}), d = mx - mn;
  v = mx; s = mx <= 0 ? 0 : d / mx; h = 0;
  if (d > 1e-9) {
    if (mx == r) h = 60 * std::fmod((g - b) / d, 6.0);
    else if (mx == g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
    if (h < 0) h += 360;
  }
}

// Decode + resize (nearest) to 224x224 RGB. Returns empty on failure.
inline std::vector<unsigned char> loadResized(const unsigned char* data, size_t len, int S = 224) {
  int w, h, c;
  unsigned char* px = stbi_load_from_memory(data, (int)len, &w, &h, &c, 3);
  if (!px) return {};
  std::vector<unsigned char> out((size_t)S * S * 3);
  for (int y = 0; y < S; y++)
    for (int x = 0; x < S; x++) {
      const unsigned char* p = px + ((size_t)(y * h / S) * w + (x * w / S)) * 3;
      std::copy(p, p + 3, &out[((size_t)y * S + x) * 3]);
    }
  stbi_image_free(px);
  return out;
}

inline Result colourDemo(const std::vector<unsigned char>& img) {
  double leaf = 0, g = 0, y = 0, b = 0, d = 0, w = 0;
  for (size_t i = 0; i + 2 < img.size(); i += 3) {
    double h, s, v; hsv(img[i] / 255.0, img[i + 1] / 255.0, img[i + 2] / 255.0, h, s, v);
    if ((s < 0.15 && v > 0.85) || v < 0.12) continue;                 // plain background
    leaf++;
    if (s < 0.15) w++;                                                  // grey/white film
    else if (h >= 70 && h <= 170 && s >= 0.25) g++;
    else if (h >= 40 && h < 70 && s >= 0.3) y++;
    else if (h >= 8 && h < 40 && s >= 0.25) (v < 0.45 ? d : b)++;
    else if (v < 0.3) d++;
  }
  Result r; r.mode = "demo (colour analysis - no trained model loaded)";
  if (leaf < 224 * 224 * 0.05) { r.label = "No leaf detected"; r.conf = 0; r.note = "Upload a clear, close-up photo of a single leaf."; return r; }
  g /= leaf; y /= leaf; b /= leaf; d /= leaf; w /= leaf;
  std::vector<std::pair<std::string, double>> sc = {
      {"Healthy", 4.0 * g - 6 * (b + y + d + w)}, {"Early Blight", 8 * b - 2 * d - 2 * y + 0.5},
      {"Late Blight", 8 * d + 2 * b - 1.0},       {"Bacterial Spot", 5 * b + 5 * y - 3.0},
      {"Powdery Mildew", 9 * w - 1.0},            {"Yellow Leaf / Chlorosis", 8 * y - 1.5 * b}};
  double z = 0; for (auto& s : sc) z += (s.second = std::exp(s.second));
  for (auto& s : sc) s.second = std::min(0.95, s.second / z);
  std::sort(sc.begin(), sc.end(), [](auto& a, auto& b2) { return a.second > b2.second; });
  r.label = sc[0].first; r.conf = sc[0].second; r.top.assign(sc.begin(), sc.begin() + 3);
  r.note = "Demo mode: estimate from leaf colours only. Train/export MobileNetV2 to ONNX for real predictions.";
  r.info = infoTable().at(r.label);
  return r;
}

#ifdef USE_ONNX
class Onnx {
 public:
  bool load(const std::string& model, const std::string& labelsFile) {
    try {
      std::ifstream lf(labelsFile); std::string l; while (std::getline(lf, l)) { if (!l.empty() && l.back() == '\r') l.pop_back(); if (!l.empty()) labels_.push_back(l); }
      if (labels_.empty()) return false;
      Ort::SessionOptions so; so.SetIntraOpNumThreads(2);
#ifdef _WIN32
      std::wstring wm(model.begin(), model.end()); sess_ = std::make_unique<Ort::Session>(env_, wm.c_str(), so);
#else
      sess_ = std::make_unique<Ort::Session>(env_, model.c_str(), so);
#endif
      Ort::AllocatorWithDefaultOptions a;
      in_ = sess_->GetInputNameAllocated(0, a).get(); out_ = sess_->GetOutputNameAllocated(0, a).get();
      return true;
    } catch (const std::exception& e) { return false; }
  }
  Result run(const std::vector<unsigned char>& img) {
    std::vector<float> x(img.size());
    for (size_t i = 0; i < img.size(); i++) x[i] = img[i] / 127.5f - 1.0f;   // MobileNetV2 preprocessing, NHWC
    std::array<int64_t, 4> shape{1, 224, 224, 3};
    auto mem = Ort::MemoryInfo::CreateCpu(OrtArenaAllocator, OrtMemTypeDefault);
    auto in = Ort::Value::CreateTensor<float>(mem, x.data(), x.size(), shape.data(), shape.size());
    const char* inn[] = {in_.c_str()}; const char* outn[] = {out_.c_str()};
    auto o = sess_->Run(Ort::RunOptions{nullptr}, inn, &in, 1, outn, 1);
    const float* p = o[0].GetTensorData<float>();
    size_t n = std::min(labels_.size(), o[0].GetTensorTypeAndShapeInfo().GetElementCount());
    std::vector<std::pair<std::string, double>> sc; for (size_t i = 0; i < n; i++) sc.push_back({labels_[i], p[i]});
    std::sort(sc.begin(), sc.end(), [](auto& a, auto& b) { return a.second > b.second; });
    Result r; r.mode = "MobileNetV2 (ONNX Runtime)"; r.label = sc[0].first; r.conf = sc[0].second;
    r.top.assign(sc.begin(), sc.begin() + std::min<size_t>(3, sc.size()));
    auto it = infoTable().find(r.label);
    r.info = it != infoTable().end() ? it->second : Info{"Prediction from the trained model.", {"Consult a local agriculture officer (KVK) to confirm before treating."}};
    return r;
  }
 private:
  Ort::Env env_{ORT_LOGGING_LEVEL_WARNING, "fasal"}; std::unique_ptr<Ort::Session> sess_;
  std::vector<std::string> labels_; std::string in_, out_;
};
#endif
}  // namespace disease
