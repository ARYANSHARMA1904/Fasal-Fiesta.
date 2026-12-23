// Module 3: crop price forecast (illustrative seasonal model, NOT live market data).
#pragma once
#include <cmath>
#include <map>
#include <string>
#include <vector>

namespace price {
struct Crop { const char* name; double base; int harvest; const char* season; };  // base = Rs/quintal
inline const std::vector<Crop>& crops() {
  static const std::vector<Crop> c = {{"Rice", 2300, 11, "Kharif"}, {"Wheat", 2275, 4, "Rabi"},
      {"Maize", 2090, 10, "Kharif"}, {"Cotton", 7000, 11, "Kharif"}, {"Sugarcane", 340, 2, "Rabi"},
      {"Potato", 1800, 3, "Rabi"}, {"Tomato", 2200, 7, "Zaid"},
      {"Mango", 6000, 5, "Zaid"}, {"Banana", 2200, 8, "Kharif"}, {"Apple", 9000, 9, "Kharif"}, {"Orange", 4500, 1, "Rabi"},
      {"Grapes", 6000, 3, "Rabi"}, {"Pomegranate", 8000, 11, "Kharif"}, {"Papaya", 2000, 12, "Rabi"}, {"Guava", 3000, 11, "Rabi"}};
  return c;
}
inline const std::map<std::string, double>& states() {
  static const std::map<std::string, double> s = {{"Chhattisgarh", 0.97}, {"Madhya Pradesh", 0.98}, {"Punjab", 1.02},
      {"Haryana", 1.02}, {"Uttar Pradesh", 1.00}, {"Maharashtra", 1.04}, {"Gujarat", 1.03}, {"Karnataka", 1.03},
      {"Tamil Nadu", 1.05}, {"West Bengal", 1.01}, {"Bihar", 0.97}, {"Rajasthan", 1.00}};
  return s;
}
inline const std::vector<std::string>& seasons() { static const std::vector<std::string> s = {"Kharif", "Rabi", "Zaid"}; return s; }

inline double estimate(const Crop& c, double stateF, const std::string& season, int month, int year) {
  const double PI = 3.14159265358979323846;
  double seasonal = 1.0 + 0.15 * std::cos(2 * PI * (month - c.harvest) / 12.0 + PI);  // lowest at harvest
  double growth = 1.0 + 0.05 * ((year - 2026) + (month - 1) / 12.0);                   // ~5%/yr inflation
  double sf = (season == c.season) ? 0.97 : 1.03;
  return c.base * seasonal * growth * stateF * sf;
}
}  // namespace price
