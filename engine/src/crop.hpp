// Module 1: crop yield prediction + fertilizer recommendation.
// Trains two Random Forests at start-up. Uses data/crop_data.csv if present,
// otherwise a documented agronomic simulator generates demo training data.
#pragma once
#include <algorithm>
#include <cctype>
#include <cmath>
#include <fstream>
#include <iostream>
#include <map>
#include <set>
#include <sstream>
#include <string>
#include "rf.hpp"

namespace crop {

struct CropInfo { std::string name; double topt, ropt, base, n, p, k; int soilA, soilB; };
inline const std::vector<CropInfo>& crops() {
  static const std::vector<CropInfo> c = {
      {"Rice", 25, 1200, 4.5, 80, 40, 40, 4, 1},   {"Wheat", 18, 600, 3.5, 120, 60, 40, 1, 2},
      {"Maize", 24, 800, 5.0, 120, 60, 40, 1, 3},  {"Cotton", 27, 700, 2.0, 120, 60, 60, 2, 1},
      {"Sugarcane", 28, 1500, 70, 150, 60, 60, 1, 2}, {"Potato", 18, 600, 22, 120, 80, 100, 0, 1},
      {"Tomato", 24, 700, 35, 100, 60, 80, 1, 3},
      // fruits (illustrative agronomic parameters)
      {"Mango", 27, 1000, 10, 100, 50, 100, 3, 1}, {"Banana", 27, 1500, 40, 200, 60, 250, 1, 4},
      {"Apple", 18, 1100, 15, 70, 35, 70, 1, 0},   {"Orange", 25, 1000, 15, 140, 60, 100, 1, 0},
      {"Grapes", 24, 700, 20, 120, 60, 120, 0, 1}, {"Pomegranate", 28, 600, 12, 100, 50, 50, 3, 0},
      {"Papaya", 27, 1500, 50, 150, 100, 150, 1, 0}, {"Guava", 26, 1000, 20, 100, 50, 50, 1, 3}};
  return c;
}
inline const std::vector<std::string>& soils() {
  static const std::vector<std::string> s = {"Sandy", "Loamy", "Black", "Red", "Clayey"};
  return s;
}

struct Input { int crop, soil; double temp, hum, moist, rain, N, P, K; };
// Raw inputs + agronomic features (distance from crop optimum, nutrient sufficiency ratios).
inline std::vector<double> features(const Input& s) {
  const auto& c = crops()[s.crop];
  return {(double)s.crop, (double)s.soil, s.temp, s.hum, s.moist, s.rain, s.N, s.P, s.K,
          std::fabs(s.temp - c.topt), std::fabs(s.rain - c.ropt) / c.ropt, s.N / c.n, s.P / c.p, s.K / c.k, std::fabs(s.moist - 60), std::fabs(s.hum - 65)};
}

inline std::string fertRule(const Input& s) {
  const auto& c = crops()[s.crop];
  double dn = std::max(0.0, (c.n - s.N) / c.n), dp = std::max(0.0, (c.p - s.P) / c.p),
         dk = std::max(0.0, (c.k - s.K) / c.k);
  double mx = std::max({dn, dp, dk});
  if (mx < 0.15) return "Organic Compost";
  if (dn > 0.3 && dp > 0.3 && dk > 0.3) return "NPK 17-17-17";
  if (dn > 0.3 && dp > 0.3) return "Urea + DAP";
  if (dn >= dp && dn >= dk) return "Urea";
  return dp >= dk ? "DAP" : "MOP (Potash)";
}

inline double simulateYield(const Input& s, std::mt19937& g) {
  const auto& c = crops()[s.crop];
  auto sq = [](double x) { return x * x; };
  double ft = std::exp(-sq((s.temp - c.topt) / 10.0));
  double fr = std::exp(-sq((s.rain - c.ropt) / (0.7 * c.ropt)));
  double fm = std::max(0.2, 1.0 - std::fabs(s.moist - 60) / 100.0);
  double fh = std::max(0.3, 1.0 - std::fabs(s.hum - 65) / 150.0);
  auto dev = [](double v, double need) { return std::min(1.0, std::fabs(v - need) / need); };
  double fn = 1.0 - 0.5 * (dev(s.N, c.n) + dev(s.P, c.p) + dev(s.K, c.k)) / 3.0;
  double fs = (s.soil == c.soilA) ? 1.1 : (s.soil == c.soilB ? 1.0 : 0.88);
  std::normal_distribution<double> noise(1.0, 0.04);
  return std::max(0.05 * c.base, c.base * 1.15 * std::pow(ft, 0.6) * std::pow(fr, 0.5) * fm * fh * fn * fs * noise(g));
}

struct Row { Input in; double y; std::string fert; };

class Model {
 public:
  struct Result { double y, lo, hi, conf; std::string fert; std::vector<std::pair<std::string, double>> top; };
  std::string source; size_t rows = 0;
  std::vector<std::string> fertClasses;

  void train(const std::string& csv) {
    std::vector<Row> data = loadCsv(csv);
    source = "dataset: " + csv;
    if (data.size() < 50) { data = generate(16000); source = "simulated demo data (add data/crop_data.csv for real data)"; }
    rows = data.size();
    std::set<std::string> fs; for (auto& r : data) fs.insert(r.fert);
    fertClasses.assign(fs.begin(), fs.end());
    Mat X; std::vector<double> yr, yc;
    for (auto& r : data) {
      X.push_back(features(r.in)); yr.push_back(r.y / crops()[r.in.crop].base);   // learn yield as a fraction of crop's typical base yield
      yc.push_back((double)(std::find(fertClasses.begin(), fertClasses.end(), r.fert) - fertClasses.begin()));
    }
    reg_.fit(X, yr, 0, 80, 18, 2, 1);
    cls_.fit(X, yc, (int)fertClasses.size(), 80, 16, 2, 2);
  }

  // Yield only (cheaper than predict(): skips the fertilizer classifier).
  double yieldOnly(const Input& in) const { return reg_.predict(features(in)) * crops()[in.crop].base; }

  // What-if explainer: set ONE factor to its ideal value for this crop, keep the rest, and report
  // the change in predicted yield. Positive gain = that factor is currently holding yield back.
  struct Factor { std::string name; double current, ideal, gain; };
  std::vector<Factor> explain(const Input& in, double* potential = nullptr) const {
    const auto& c = crops()[in.crop];
    const double base = yieldOnly(in);
    std::vector<Factor> out;
    auto probe = [&](const char* name, Input x, double cur, double ideal) { out.push_back({name, cur, ideal, yieldOnly(x) - base}); };
    { Input x = in; x.temp = c.topt;  probe("temperature", x, in.temp, c.topt); }
    { Input x = in; x.hum = 65;       probe("humidity", x, in.hum, 65); }
    { Input x = in; x.moist = 60;     probe("moisture", x, in.moist, 60); }
    { Input x = in; x.rain = c.ropt;  probe("rainfall", x, in.rain, c.ropt); }
    { Input x = in; x.N = c.n;        probe("N", x, in.N, c.n); }
    { Input x = in; x.P = c.p;        probe("P", x, in.P, c.p); }
    { Input x = in; x.K = c.k;        probe("K", x, in.K, c.k); }
    { Input x = in; x.soil = c.soilA; probe("soil", x, in.soil, c.soilA); }
    if (potential) { Input x = in; x.temp = c.topt; x.hum = 65; x.moist = 60; x.rain = c.ropt; x.N = c.n; x.P = c.p; x.K = c.k; x.soil = c.soilA; *potential = yieldOnly(x); }
    std::sort(out.begin(), out.end(), [](const Factor& a, const Factor& b) { return a.gain > b.gain; });
    return out;
  }

  Result predict(const Input& in) const {
    auto x = features(in);
    auto v = reg_.perTree(x); std::sort(v.begin(), v.end());
    Result r;
    double b = crops()[in.crop].base;
    r.y = reg_.predict(x) * b; r.lo = v[v.size() / 10] * b; r.hi = v[v.size() * 9 / 10] * b;
    auto p = cls_.proba(x);
    std::vector<int> o(p.size()); std::iota(o.begin(), o.end(), 0);
    std::sort(o.begin(), o.end(), [&](int a, int b) { return p[a] > p[b]; });
    r.fert = fertClasses[o[0]]; r.conf = p[o[0]];
    for (size_t i = 0; i < o.size() && i < 3; i++) r.top.push_back({fertClasses[o[i]], p[o[i]]});
    return r;
  }

 private:
  Forest reg_, cls_;

  static std::vector<Row> generate(int n) {
    std::mt19937 g(7); std::vector<Row> d;
    auto U = [&](double a, double b) { return std::uniform_real_distribution<double>(a, b)(g); };
    auto Nrm = [&](double m, double sd, double lo, double hi) {
      return std::clamp(std::normal_distribution<double>(m, sd)(g), lo, hi); };
    for (int i = 0; i < n; i++) {   // sample mostly around realistic growing conditions for the chosen crop
      int ci = (int)(g() % crops().size()); const auto& c = crops()[ci];
      Input s{ci, (int)(g() % soils().size()), Nrm(c.topt, 5, 5, 45), Nrm(65, 12, 20, 100), Nrm(60, 10, 10, 95),
              Nrm(c.ropt, 0.3 * c.ropt, 100, 3000), U(0.1, 1.6) * c.n, U(0.1, 1.6) * c.p, U(0.1, 1.6) * c.k};
      d.push_back({s, simulateYield(s, g), fertRule(s)});
    }
    return d;
  }

  static std::string low(std::string s) { for (auto& c : s) c = (char)std::tolower((unsigned char)c); return s; }
  static std::vector<Row> loadCsv(const std::string& path) {
    std::vector<Row> d; std::ifstream f(path); if (!f) return d;
    std::string line; std::getline(f, line);
    std::map<std::string, int> col; { std::stringstream ss(line); std::string h; int i = 0;
      while (std::getline(ss, h, ',')) { while (!h.empty() && std::isspace((unsigned char)h.back())) h.pop_back(); col[low(h)] = i++; } }
    for (auto k : {"crop", "soil", "temperature", "humidity", "moisture", "rainfall", "n", "p", "k", "yield", "fertilizer"})
      if (!col.count(k)) { std::cerr << "CSV missing column: " << k << "\n"; return {}; }
    while (std::getline(f, line)) {
      std::vector<std::string> c; std::stringstream ss(line); std::string t;
      while (std::getline(ss, t, ',')) c.push_back(t);
      if (c.size() < col.size()) continue;
      try {
        int ci = -1, si = -1;
        for (size_t i = 0; i < crops().size(); i++) if (low(crops()[i].name) == low(c[col["crop"]])) ci = (int)i;
        for (size_t i = 0; i < soils().size(); i++) if (low(soils()[i]) == low(c[col["soil"]])) si = (int)i;
        if (ci < 0 || si < 0) continue;
        auto N = [&](const char* k) { return std::stod(c[col[k]]); };
        std::string fert = c[col["fertilizer"]]; while (!fert.empty() && std::isspace((unsigned char)fert.back())) fert.pop_back();
        d.push_back({{ci, si, N("temperature"), N("humidity"), N("moisture"), N("rainfall"), N("n"), N("p"), N("k")}, N("yield"), fert});
      } catch (...) { continue; }
    }
    return d;
  }
};
}  // namespace crop
