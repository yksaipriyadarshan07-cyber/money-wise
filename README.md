# MoneyWise — Pocket Money and Savings Tracker

A browser-based personal finance tracker built for students to record pocket money received and daily expenses, understand spending categories, and stay on pace towards a dated savings goal. Built for the **IAIB 2026 Build-A-Thon**.

**Live demo:** https://deploy-project-a4ef13.netlify.app

AI disclosure: AI tools (including OpenCode, Google Antigravity, Google Gemini / AI Studio, GitHub Copilot, Claude by Anthropic, and ChatGPT) were used to help build, plan, review, and polish this app.

No login, account, or backend server is required — all entries and goals persist locally inside the browser via `localStorage`.

## Features Implemented (F1–F6 + Bonus)

- **F1 — Add an entry**: Log date, Money In / Money Out, category, positive amount in ₹, and an optional note with strict validation (rejects blank fields, zero/negative numbers, invalid calendar dates like Feb 30, and excessive amounts).
- **F2 — Saved history**: Displays all saved records newest first, persisted automatically in `localStorage` across refreshes and browser restarts. Preloaded with fictional sample data for **Kabir**.
- **F3 — Edit and delete**: Edit any entry or delete it with inline confirmation (no blocking browser popups). Dashboard totals, charts, goal progress, milestones, and smart alerts recalculate instantly.
- **F4 — Filter and search**: Live search across notes, categories, amounts, and dates, plus category dropdown, Money In/Out toggle, custom From/To date range, quick presets (`All time`, `This week (7d)` = today + 6 previous days, `This month`), and CSV export.
- **F5 — Goal and dashboard**: Editable savings goal (name, target amount ₹, target date) with live KPI totals, a **Spending by Category** donut chart, a **This Week Cash Flow** bar chart, and a visual goal progress bar.
- **F6 — Smart alerts**: Real-time dynamic messages recalculated on every change, including:
  - Daily goal pace (date-based): e.g. *"Save ₹55 a day to reach your goal in 20 days."*
  - Top category share: e.g. *"Food & Snacks are 45% of your spending."*
  - Date-based inactivity / no-spend streak reminder and last-7-days summary.
  - Monthly spending budget guard alert.
- **Optional bonuses included**: Monthly spending budget bar, no-spend streak detection, and automatic savings milestones/badges.
- **Interactive 3D experience**: Real-time Three.js studio backdrop featuring a multi-part obsidian & gold vault sculpture, procedurally textured embossed Rupee (`₹`) coins, floating luminous particles, dynamic cursor-responsive lighting, soft shadows, post-processing bloom (`EffectComposer` + `UnrealBloomPass`), and a desktop magnetic custom cursor.

## Screenshots

![MoneyWise Overview Dashboard](docs/dashboard.png)

![MoneyWise Transaction History](docs/history.png)

![MoneyWise Mobile Overview](docs/mobile.png)

## Tech Stack & Libraries Used

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **Three.js** (WebGL 3D background, `RoomEnvironment`, `RectAreaLightUniformsLib`, `EffectComposer`, `UnrealBloomPass`)
- **Recharts** (Spending by Category donut chart & 7-day cash flow bar chart)
- **Lucide React** (UI icons)
- **Google Fonts**: `Outfit`, `DM Sans`, and `JetBrains Mono`
- Browser **`localStorage`** for private offline-capable persistence
- **Netlify** (hosting)
- **Google Antigravity** (AI coding agent used for fixes)
- **Playwright** (only used to capture screenshots, not a project dependency)

## Running Locally

```bash
npm install
npm run dev
```

## Privacy Note

This app does not collect personal data, does not use authentication, and requires no API keys or secrets. All sample entries use fictional data only.
