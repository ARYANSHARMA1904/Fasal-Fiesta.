// Fasal Fiesta - AI smart agriculture platform. C++17 backend (cpp-httplib + nlohmann/json).
#include <cstdlib>
#include <ctime>
#include <algorithm>
#include <filesystem>
#include <iostream>
#include <sstream>
#include "httplib.h"
#include "json.hpp"
#include "crop.hpp"
#include "disease.hpp"
#include "price.hpp"

using json = nlohmann::json;
namespace fs = std::filesystem;

static void send(httplib::Response& res, const json& j, int status = 200) {
  res.status = status; res.set_content(j.dump(), "application/json");
}
static double num(const json& j, const char* k, double lo, double hi) {
  const json& v = j.at(k);
  double x = v.is_string() ? std::stod(v.get<std::string>()) : v.get<double>();
  if (!std::isfinite(x) || x < lo || x > hi) {
    std::ostringstream m; m << k << " must be between " << lo << " and " << hi; throw std::invalid_argument(m.str());
  }
  return x;
}
template <class F> static int indexOf(const std::string& name, size_t n, F getName) {
  for (size_t i = 0; i < n; i++) if (getName(i) == name) return (int)i;
  throw std::invalid_argument("unknown value: " + name);
}
static bool isFruit(const std::string& n) {
  static const char* F[] = {"Mango", "Banana", "Apple", "Orange", "Grapes", "Pomegranate", "Papaya", "Guava"};
  for (auto f : F) if (n == f) return true;
  return false;
}
static std::string adviceFor(const std::string& f) {
  if (f == "Urea") return "Nitrogen is low. Apply urea in split doses (basal + top dressing).";
  if (f == "DAP") return "Phosphorus is low. Apply DAP as basal dose at sowing.";
  if (f == "MOP (Potash)") return "Potassium is low. Apply muriate of potash (MOP) before sowing.";
  if (f == "Urea + DAP") return "Nitrogen and phosphorus are low. Use urea and DAP together.";
  if (f == "NPK 17-17-17") return "All three nutrients are low. A balanced NPK complex fits best.";
  return "Nutrients are adequate. Maintain soil health with compost or farmyard manure.";
}

int main(int argc, char** argv) {
  int port = 8080; std::string staticDir, host = "127.0.0.1";
  for (int i = 1; i < argc; i++) {
    std::string a = argv[i];
    if (a == "--port" && i + 1 < argc) port = std::atoi(argv[++i]);
    else if (a == "--static" && i + 1 < argc) staticDir = argv[++i];
    else if (a == "--host" && i + 1 < argc) host = argv[++i];
  }
  if (staticDir.empty()) for (auto d : {"static", "../static", "../../static"}) if (fs::exists(fs::path(d) / "index.html")) { staticDir = d; break; }
  std::string dataDir = fs::exists("data") ? "data" : "../data", modelDir = fs::exists("model") ? "model" : "../model";

  std::cout << "Training Random Forest models...\n";
  crop::Model cropModel; cropModel.train(dataDir + "/crop_data.csv");
  std::cout << "  trained on " << cropModel.rows << " rows (" << cropModel.source << ")\n";

#ifdef USE_ONNX
  disease::Onnx onnx; bool haveOnnx = onnx.load(modelDir + "/mobilenetv2.onnx", modelDir + "/labels.txt");
  std::cout << "  disease model: " << (haveOnnx ? "MobileNetV2 ONNX loaded" : "ONNX model not found, using demo mode") << "\n";
#else
  (void)modelDir; std::cout << "  disease model: demo mode (build with -DUSE_ONNX=ON for MobileNetV2)\n";
#endif

  httplib::Server svr;
  svr.set_payload_max_length(12 * 1024 * 1024);

  svr.Get("/api/options", [&](const httplib::Request&, httplib::Response& res) {
    json o; for (auto& c : crop::crops()) o["crops"].push_back(c.name);
    for (auto& s : crop::soils()) o["soils"].push_back(s);
    for (auto& c : price::crops()) o["price_crops"].push_back(c.name);
    for (auto& s : price::states()) o["states"].push_back(s.first);
    o["seasons"] = price::seasons();
    o["yield_unit"] = "tonnes/hectare"; o["model_source"] = cropModel.source;
    for (auto& c : crop::crops()) if (isFruit(c.name)) o["fruits"].push_back(c.name);
    o["training_rows"] = cropModel.rows; o["version"] = 3;
    send(res, o);
  });

  svr.Post("/api/yield", [&](const httplib::Request& req, httplib::Response& res) {
    try {
      json j = json::parse(req.body);
      std::string cn = j.at("crop").get<std::string>(), sn = j.at("soil").get<std::string>();
      crop::Input in{indexOf(cn, crop::crops().size(), [](size_t i) { return crop::crops()[i].name; }),
                     indexOf(sn, crop::soils().size(), [](size_t i) { return crop::soils()[i]; }),
                     num(j, "temperature", 0, 55), num(j, "humidity", 0, 100), num(j, "moisture", 0, 100),
                     num(j, "rainfall", 0, 5000), num(j, "N", 0, 500), num(j, "P", 0, 500), num(j, "K", 0, 500)};
      auto r = cropModel.predict(in); const auto& c = crop::crops()[in.crop];
      json o = {{"crop", cn}, {"yield", r.y}, {"yield_low", r.lo}, {"yield_high", r.hi}, {"unit", "tonnes/hectare"},
                {"fertilizer", r.fert}, {"confidence", r.conf}, {"advice", adviceFor(r.fert)},
                {"nutrients", {{"labels", {"N", "P", "K"}}, {"current", {in.N, in.P, in.K}}, {"ideal", {c.n, c.p, c.k}}}},
                {"note", "Indicative estimate. Confirm with a soil test and your local agriculture officer."}};
      for (auto& t : r.top) o["alternatives"].push_back({{"name", t.first}, {"probability", t.second}});
      double potential = 0; json ex = json::array();
      for (auto& f : cropModel.explain(in, &potential)) {
        json e = {{"factor", f.name}, {"gain", f.gain}, {"gain_pct", r.y > 0 ? f.gain / r.y * 100.0 : 0.0}};
        if (f.name == "soil") { e["current"] = crop::soils()[(int)f.current]; e["ideal"] = crop::soils()[(int)f.ideal]; }
        else { e["current"] = f.current; e["ideal"] = f.ideal; }
        ex.push_back(e);
      }
      o["explain"] = ex; o["potential"] = potential;
      send(res, o);
    } catch (const json::exception&) { send(res, {{"error", "Missing or invalid fields"}}, 400);
    } catch (const std::exception& e) { send(res, {{"error", e.what()}}, 400); }
  });

  // Crop advisor: run every crop/fruit through the Random Forest for this field, price it, rank by revenue.
  svr.Post("/api/recommend", [&](const httplib::Request& req, httplib::Response& res) {
    try {
      json j = json::parse(req.body);
      int soil = indexOf(j.at("soil").get<std::string>(), crop::soils().size(), [](size_t i) { return crop::soils()[i]; });
      double T = num(j, "temperature", 0, 55), H = num(j, "humidity", 0, 100), M = num(j, "moisture", 0, 100),
             R = num(j, "rainfall", 0, 5000), N = num(j, "N", 0, 500), P = num(j, "P", 0, 500), K = num(j, "K", 0, 500);
      std::string st = j.value("state", std::string("Madhya Pradesh"));
      auto sit = price::states().find(st); if (sit == price::states().end()) throw std::invalid_argument("unknown state: " + st);
      std::time_t now = std::time(nullptr); std::tm lt{};
#ifdef _WIN32
      localtime_s(&lt, &now);
#else
      localtime_r(&now, &lt);
#endif
      int month = j.contains("month") ? (int)num(j, "month", 1, 12) : lt.tm_mon + 1;
      int year = j.contains("year") ? (int)num(j, "year", 2020, 2100) : lt.tm_year + 1900;
      std::vector<json> rows;
      for (size_t ci = 0; ci < crop::crops().size(); ci++) {
        const auto& ci_ = crop::crops()[ci];
        const price::Crop* pc = nullptr; for (auto& c : price::crops()) if (ci_.name == c.name) pc = &c;
        if (!pc) continue;
        auto r = cropModel.predict(crop::Input{(int)ci, soil, T, H, M, R, N, P, K});
        double pr = price::estimate(*pc, sit->second, pc->season, month, year);
        rows.push_back({{"crop", ci_.name}, {"yield", r.y}, {"yield_low", r.lo}, {"yield_high", r.hi}, {"price", std::round(pr)},
                        {"income", std::round(r.y * 10.0 * pr)}, {"fit", std::min(1.0, r.y / (1.15 * ci_.base))},
                        {"fertilizer", r.fert}, {"season", pc->season}, {"fruit", isFruit(ci_.name)}});
      }
      std::sort(rows.begin(), rows.end(), [](const json& a, const json& b) { return a["income"].get<double>() > b["income"].get<double>(); });
      send(res, {{"results", rows}, {"state", st}, {"month", month}, {"year", year}, {"unit_income", "Rs/hectare"},
                 {"note", "Revenue = predicted yield x estimated price, before costs. Illustrative."}});
    } catch (const json::exception&) { send(res, {{"error", "Missing or invalid fields"}}, 400);
    } catch (const std::exception& e) { send(res, {{"error", e.what()}}, 400); }
  });

  svr.Post("/api/disease", [&](const httplib::Request& req, httplib::Response& res) {
    try {
      if (!req.form.has_file("image")) return send(res, {{"error", "Upload a leaf image in the 'image' field"}}, 400);
      auto f = req.form.get_file("image");
      auto img = disease::loadResized((const unsigned char*)f.content.data(), f.content.size());
      if (img.empty()) return send(res, {{"error", "Could not read image. Use JPG, PNG or BMP."}}, 400);
      disease::Result r;
#ifdef USE_ONNX
      r = haveOnnx ? onnx.run(img) : disease::colourDemo(img);
#else
      r = disease::colourDemo(img);
#endif
      json o = {{"disease", r.label}, {"confidence", r.conf}, {"mode", r.mode}, {"note", r.note},
                {"description", r.info.desc}, {"treatment", r.info.treatment}};
      for (auto& t : r.top) o["top"].push_back({{"name", t.first}, {"probability", t.second}});
      send(res, o);
    } catch (const std::exception& e) { send(res, {{"error", e.what()}}, 500); }
  });

  svr.Post("/api/price", [&](const httplib::Request& req, httplib::Response& res) {
    try {
      json j = json::parse(req.body);
      std::string cn = j.at("crop").get<std::string>(), st = j.at("state").get<std::string>(), se = j.at("season").get<std::string>();
      int ci = indexOf(cn, price::crops().size(), [](size_t i) { return std::string(price::crops()[i].name); });
      auto sit = price::states().find(st); if (sit == price::states().end()) throw std::invalid_argument("unknown state: " + st);
      if (std::find(price::seasons().begin(), price::seasons().end(), se) == price::seasons().end()) throw std::invalid_argument("unknown season: " + se);
      int month = (int)num(j, "month", 1, 12), year = (int)num(j, "year", 2020, 2100);
      const auto& c = price::crops()[ci];
      static const char* M[] = {"Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"};
      json o = {{"crop", cn}, {"state", st}, {"unit", "Rs/quintal"}, {"selected_index", 3}, {"labels", json::array()}, {"prices", json::array()}};
      long base = (long)year * 12 + (month - 1);
      for (int k = -3; k <= 8; k++) {
        long s = base + k; int m = (int)(s % 12) + 1, y = (int)(s / 12);
        o["labels"].push_back(std::string(M[m - 1]) + " " + std::to_string(y));
        o["prices"].push_back(std::round(price::estimate(c, sit->second, se, m, y)));
      }
      double now = o["prices"][3], nxt = o["prices"][4]; double ch = (nxt - now) / now * 100;
      o["price"] = now; o["change_pct"] = ch; o["trend"] = ch > 1 ? "rising" : (ch < -1 ? "falling" : "stable");
      o["note"] = "Illustrative seasonal forecast, not live market data.";
      send(res, o);
    } catch (const json::exception&) { send(res, {{"error", "Missing or invalid fields"}}, 400);
    } catch (const std::exception& e) { send(res, {{"error", e.what()}}, 400); }
  });

  if (!staticDir.empty()) svr.set_mount_point("/", staticDir);   // optional: engine also works API-only behind Node
  std::cout << "Fasal Fiesta ML engine listening on " << host << ":" << port << "\n";
  if (!svr.listen(host, port)) { std::cerr << "Failed to bind port " << port << "\n"; return 1; }
  return 0;
}
