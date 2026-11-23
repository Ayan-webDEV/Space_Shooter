# SPACE SHOOTER ODYSSEY
### 2D Arcade Space Combat Game + Authoritative Economy & Ads Backend

[![Status](https://img.shields.io/badge/status-completed-brightgreen)](#)
[![Build](https://img.shields.io/badge/build-passing-brightgreen)](#)
[![Stack](https://img.shields.io/badge/stack-React_18_+_Node.js_Express_+_Canvas_2D-blue)](#)
[![Deployment](https://img.shields.io/badge/deploy-Render_Blueprint-46E3B7)](#)
[![License](https://img.shields.io/badge/license-MIT-green)](#)

A browser-based space combat arcade game built with a 60 FPS HTML5 Canvas engine, React UI, and an authoritative Node.js backend managing player progression, double-entry wallet ledgers, anti-cheat validation, and a rewarded ads economy.

---

## 📌 Project Overview & Final Status

> **Status:** **Completed & Production Ready**  
> All core gameplay loops, player progression systems, backend wallet ledgers, procedural audio synthesis, and the cloud deployment blueprint on Render are fully implemented, tested, and operational.

---

## 🛠️ Complete Feature Architecture

### 1. 60 FPS Canvas 2D Combat Engine
- **Delta-Time Physics Loop:** Smooth framerate-independent rendering with starfield parallax, high-speed projectile tracking, particle thruster plumes, and custom hitboxes.
- **Dual Control Schemes:** 
  - **Desktop:** Keyboard navigation (`WASD` / Arrow keys) + Spacebar firing with optional auto-fire toggle.
  - **Mobile:** Touch drag control and virtual steering targeting.
- **8 Combat Pickups & Power-Ups:** Shield Pulse, Rapid Fire, Spread Shot, Homing Missiles, EMP Blast, Repair Drone, Overdrive, and Emergency Warp with real-time countdown meters and duration cooldowns.
- **Enemy & Boss Archetypes:** 5 enemy roles (Scout, Interceptor, Armored Cruiser, Gunship, Elite) with unique AI attack behaviors and multi-phase boss encounters.
- **Sector Campaign:** 5 cosmic sectors featuring distinct mission objectives, star rating evaluations (1–3 stars), and milestone rewards.

### 2. Fleet Hangar & Player Progression
- **5 Unlockable Ships:** Aero Interceptor, Valkyrie Striker, Aegis Guardian, Chronos Support Craft, and Quantum Phantom X-1, each with distinct speed, armor, shield, and weapon calibrations.
- **Hangar Calibrations:** Multi-tier attribute upgrades (Hull Armor, Damage, Fire Rate, Speed, Shield Capacity, Cooldown Reduction) with server-authoritative balance verification.
- **Retention Mechanics:** 7-Day Login Streak calendar with escalating credit grants, 3 rotating daily tactical directives, and 10 tracked player achievements.

### 3. Authoritative Backend & Economy System
- **Node.js / Express RESTful API:** Clean modular architecture for authentication, session lifecycle, fleet management, and economy auditing.
- **Dual-Mode Persistence:** Native MongoDB driver connectivity with seamless automatic fallback to a thread-safe transactional in-memory store.
- **Double-Entry Wallet Ledger:** Server-authoritative credit balances with atomic balance updates, immutable transaction histories (`balanceBefore` / `balanceAfter`), and strict overdraft prevention.
- **State-Machine Rewarded Ads:** Strict 7-step lifecycle (`OFFERED` &rarr; `REQUESTED` &rarr; `AD_STARTED` &rarr; `AD_COMPLETED` &rarr; `VERIFYING` &rarr; `VERIFIED` &rarr; `GRANTED`) preventing duplicate or replayed claims.
- **Anti-Cheat Validation:** Server validates mission elapsed durations, score anomalies, and prevents session replay or token reuse.

### 4. Procedural Web Audio Engine
- **Zero External Audio Dependencies:** Synthesizes all sound effects (laser blasts, explosions, shield impacts, warning sirens, UI chimes) and ambient cosmic background music directly via the Web Audio API.

### 5. Infrastructure & Ads Management
- **Render Blueprint (`render.yaml`):** Production Infrastructure-as-Code automating the deployment of both the API Web Service and the React/Vite Static Site with zero-configuration routing.
- **Pluggable Ad Network Adapters:** Universal adapter supporting built-in simulation, Google AdMob Server-to-Server (SSV), Unity Ads, and custom verification webhooks.
- **Runtime Environment Control:** Master ads killswitch, placement toggles (revive, double score, double credits, extra shield), daily/hourly caps, and cooldown intervals.

---

## 🌐 Cloud Deployment (Render Blueprint)

The repository is configured for one-click deployment via [Render](https://render.com) using [render.yaml](file:///A:/VELOOPproject/render.yaml):

| Service | Type | Directory | Build Command | Start / Publish | Health Check |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`space-shooter-api`** | Web Service (Node.js) | `server` | `npm install` | `npm start` | `/api/health` |
| **`space-shooter-client`** | Static Site (React/Vite) | `client` | `npm install && npm run build` | `dist` | `/* -> /index.html` (SPA rewrite) |

### Deployment Steps
1. Push repository to GitHub.
2. In [Render Dashboard](https://dashboard.render.com), click **New +** &rarr; **Blueprint**.
3. Select your repository. Render automatically configures both services and connects environment variables.
4. *(Optional)* Set `MONGODB_URI` if connecting to MongoDB Atlas. If omitted, the server operates on the built-in transactional in-memory store with zero configuration.

---

## ⚙️ Environment Variables Reference

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `GAME_NAME` / `VITE_GAME_NAME` | `SPACE SHOOTER ODYSSEY` | Dynamic game identity across client and server |
| `PORT` | `5000` / `10000` | Backend API port |
| `NODE_ENV` | `development` / `production` | Runtime mode |
| `JWT_SECRET` | _Auto-generated_ | Cryptographic secret for pilot authentication |
| `CORS_ORIGIN` | `*` | Allowed CORS origins for frontend requests |
| `AD_PROVIDER` | `simulated_provider` | Active ad adapter (`simulated_provider`, `admob`, `unity`, `custom`) |
| `ADS_ENABLED` | `true` | Master killswitch for rewarded ads |
| `AD_REVIVE_ENABLED` | `true` | Allows emergency revive via rewarded ad |
| `AD_DOUBLE_SCORE_ENABLED` | `true` | Allows 2x score multiplier offer on victory |
| `AD_DOUBLE_CREDITS_ENABLED`| `true` | Allows 2x credit bonus offer on victory |
| `AD_EXTRA_SHIELD_ENABLED` | `true` | Pre-mission tactical +50 shield booster |
| `MAX_REWARDED_ADS_PER_DAY` | `10` | Daily cap on rewarded ads per pilot |
| `MAX_REWARDED_ADS_PER_SESSION`| `5` | Maximum rewarded ads per mission session |
| `MAX_REWARDED_PER_HOUR` | `8` | Maximum ads allowed per hour |
| `MIN_SECONDS_BETWEEN_REWARDED_ADS` | `30` | Enforced cooldown between ad views |
| `MAX_REVIVES_PER_MISSION` | `1` | Enforced limit of 1 revive per mission |

---

## 📁 Repository Structure

```
space-shooter-odyssey/
├── client/                     # Frontend React 18 + Vite Application
│   ├── src/
│   │   ├── audio/              # Procedural Web Audio synthesizer (SoundFX & Music)
│   │   ├── components/         # UI Modals, Navbar, HUD, and Leaderboards
│   │   ├── config/             # Centralized gameConfig.js with dynamic URL normalization
│   │   ├── game/               # Canvas 2D GameEngine.js & particle systems
│   │   ├── pages/              # Home, Campaign, Hangar, Armory, Dashboard, Admin
│   │   └── services/           # Axios/Fetch API client layer
│   ├── index.html              # HTML5 canvas container
│   ├── package.json            # Client scripts & dependencies
│   └── vite.config.js          # Vite build pipeline
├── server/                     # Backend Node.js + Express API
│   ├── src/
│   │   ├── config/             # Database and economy configurations
│   │   ├── controllers/        # Auth, Game, Fleet, Economy & Admin controllers
│   │   ├── data/               # Missions, ships, power-ups, and bosses data
│   │   ├── middleware/         # JWT verification, CORS & rate limiters
│   │   ├── models/             # Authoritative store and transaction ledgers
│   │   ├── routes/             # RESTful API route definitions
│   │   ├── services/           # Session lifecycles, wallet, anti-cheat & ads
│   │   └── server.js           # Server entry point & graceful shutdown
│   ├── tests/                  # Automated integration test suite
│   └── package.json            # Server scripts & dependencies
├── render.yaml                 # Render Infrastructure-as-Code Blueprint
├── .env.example                # Master environment configuration template
├── .gitignore                  # Git exclusions
└── package.json                # Root orchestration scripts
```

---

## 🚀 Local Setup & Development

### Prerequisites
- **Node.js:** v18+ recommended (tested on Node v20/v24)
- **npm:** v9+

### Installation & Run
```bash
# 1. Clone repository
git clone https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
cd <YOUR_REPO>

# 2. Install all dependencies across client and server
npm run install:all

# 3. Start Backend (Terminal 1)
cd server
npm start

# 4. Start Frontend (Terminal 2)
cd client
npm run dev
```

Open `http://localhost:3000` in your web browser.

---

## 🧪 Automated Testing

Run the automated backend test suite:
```bash
cd server
npm test
```

### Verified Test Assertions:
- Dynamic Game Name health endpoint resolution.
- Pilot registration, bcrypt password hashing, and JWT token issuance.
- Authoritative wallet credit initialization and balance retrieval.
- Anti-overdraft ledger enforcement (rejects purchases exceeding balance).
- Rewarded ad 7-stage state machine transitions and idempotency protections.
- Anti-cheat mission duration validation (rejects impossibly fast clears).

---

## 📄 License
This project is licensed under the MIT License - open source for learning, building, and gaming.
