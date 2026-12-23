# 🌾 Fasal Fiesta: AI Smart Agriculture Platform

**Live demo:** _paste your link here_ &nbsp;·&nbsp; click **"Try the demo"** on the login screen, no sign-up needed.

A full-stack farming assistant for **7 crops and 8 fruits**, in **English and Hindi**, with light and dark themes. It answers the question farmers actually ask: *"what should I grow, and why?"*

![dashboard](docs/dashboard.png)

## Features
| | |
|---|---|
| 🧭 **Crop Advisor** | Describe your field and the engine tests all 15 crops and fruits, then ranks them by expected revenue and field fit. Filter crops/fruits, sort, and open any result in the yield tool |
| 🌦 **Weather auto-fill** | Search a village/city (or use GPS) and temperature, humidity and rainfall are filled from real weather data (Open-Meteo) |
| 🔍 **Explainable predictions** | Every yield forecast shows *why*: which factor holds yield back and how much it would gain if fixed (what-if analysis computed in C++), plus the yield potential with ideal conditions |
| 🔊 **Hindi voice** | Results can be read aloud in Hindi or English, and forms can be filled by speaking ("तापमान 28 बारिश 900 नाइट्रोजन 80") |
| 🌱 Yield and fertilizer | Random Forest regressor and classifier written from scratch in C++ |
| 🍃 Leaf disease scan | Colour-analysis demo mode, or real MobileNetV2 through ONNX Runtime (see `engine/model/README.md`) |
| 📈 Price forecast | Seasonal model with a 12-month trend |
| 👤 Accounts | Email and password, per-user history and stats in SQLite, plus a one-click guest demo |

## Architecture
```
Browser (HTML/CSS/JS · Chart.js · EN/HI · light/dark · Web Speech API)
        │  REST + HttpOnly cookie session
Node.js + Express ──► SQLite (users, sessions, per-user history)
        │  │  └────► Open-Meteo (geocoding + weather archive)
        │  HTTP (localhost)
C++17 ML engine: 2 Random Forests (yield, fertilizer) · crop ranking · what-if explainer · image analysis
```
The Node server starts the engine automatically and is the only public entry point.

## Run locally
Requirements: **Node.js 20 or 22 LTS** and a **C++17 compiler** (g++ / MinGW / MSVC).

**Windows:** double-click or run `run.bat`. It installs packages, builds the engine if needed and opens the browser.

**Manual (from the project root):**
```bash
npm install
npm start
```
`npm start` automatically builds `engine/fasalfiesta` (or `engine/fasalfiesta.exe`) with g++ when it is missing, starts it on port 8081 and connects the Node.js gateway to it. Open http://localhost:3000/.

Environment variables: `PORT` (3000), `ENGINE_PORT` (8081), `DATA_DIR` (SQLite folder, default `../storage`), `ENGINE_URL` (external engine). After changing C++ code, delete the engine executable and run `npm start` again.

## Deploy (Render, Docker)
Push to GitHub, then on render.com choose **New, Web Service**, select the repo (the `Dockerfile` is detected) and deploy. The free plan sleeps when idle and its disk is ephemeral, so accounts disappear on restart. Use the **guest demo** for recruiters, or attach a persistent disk and set `DATA_DIR`.

## Honest status
| Part | Status |
|---|---|
| Auth, history, stats, themes, Hindi UI | Working |
| Crop Advisor, explainer | Working, driven by the Random Forest below |
| Yield/fertilizer model | Trained at start-up on **simulated** agronomic data (16,000 rows). Drop a real `engine/data/crop_data.csv` to use real data |
| Fruit parameters and prices | Illustrative values, not field-validated. Advisor revenue is before costs; fruit trees take years to bear |
| Explainer | Model-based what-if estimates, not guarantees |
| Weather auto-fill | Needs internet. Rainfall is the last 12 months, temperature and humidity the last 90 days. Soil moisture and NPK must come from the farmer's soil (Soil Health Card) |
| Voice | Uses the browser's Web Speech API (Chrome/Edge/Android Chrome). Speech recognition may send audio to the browser vendor. A Hindi voice must be installed on the device for read-aloud |
| Disease detection | Colour-analysis **demo** until an ONNX MobileNetV2 model is added |
| Price forecast | Illustrative seasonal model, **not** live market data |
| Email | No verification or password-reset emails (needs an SMTP service) |

## API
`POST /api/auth/signup|login|guest|logout` · `GET /api/me` · `PUT /api/me/prefs` · `GET /api/options` · `POST /api/yield` · `POST /api/recommend` · `POST /api/disease` (multipart `image`) · `POST /api/price` · `GET /api/geocode?q=` · `GET /api/weather?lat=&lon=` · `GET|DELETE /api/history` · `GET /api/stats` · `GET /api/health`

Weather data by [Open-Meteo.com](https://open-meteo.com) (CC BY 4.0).
