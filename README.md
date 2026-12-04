# Jeopardy Multiplayer Studio

Full-stack real-time multiplayer Jeopardy trivia game built with **Node.js + native RFC 6455 WebSockets + 4-Theme PWA Frontend** (zero external dependencies required to run!).

## Features Included

- **Authentic Game Structure**: Single Jeopardy (6×5), Double Jeopardy (6×5 + 2 Daily Doubles), and Final Jeopardy (hidden wagers + synchronized reveal + Podium).
- **Critical "Who / What is / are" Phrasing Mechanic**: 4-way phrasing selector (`1-4` hotkeys) with **Strict Mode** (wrong phrasing deducts points) and **Assisted Mode** (+20% phrasing bonus).
- **Authoritative Buzzer & Telemetry HUD**: Server-timestamped buzzes, **250ms early-buzz lockout penalties**, reaction speed in `ms`, accuracy %, and streak counters.
- **4 Live-Switchable Themes**: **iOS Clean** (frosted glass), **Futuristic Neon**, **Minimal Studio**, and **Easy / Accessible** (oversized tap targets & slower timers).
- **Multiplayer & Smart AI Bots**: 4-letter Room Codes, shareable invite links (`?room=ABCD`), Host/Player/Spectator roles, 8 funny avatars with emotes, and 3 distinct AI Bot personas (`Prof. Byte`, `Chaos Raccoon`, `Zen Nova`).
- **Retention & Host Pro**: Seeded **Daily Jeopardy Drop** with `localStorage` streaks + spoiler-free emoji scorecard sharing, custom room branding, and a **CSV Custom Trivia Pack Importer**.

## Quick Start (Mac / Windows / Linux)

Requires **Node.js 18+** (no `npm install` needed!).

```bash
cd jeopardy-multiplayer
npm start
```

Open **http://localhost:3000** on your Mac. To let friends join on their phones over the same Wi-Fi, share `http://<your-mac-local-ip>:3000`.

## Run Automated Tests

```bash
npm test
```

## Deploy Online (Render / Railway / Fly.io)

This repo includes a production `Dockerfile` and binds to `process.env.PORT` (`0.0.0.0`), so you can deploy it directly to **Render**, **Railway**, or **Fly.io** in one click to play online with friends anywhere in the world.
