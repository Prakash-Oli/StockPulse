<p align="center">
  <img src="https://img.shields.io/badge/StockPulse-Market%20Intelligence-4f46e5?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="StockPulse Banner"/>
</p>

<h1 align="center">📈 StockPulse</h1>

<p align="center">
  <strong>A modern Node.js &amp; Express stock intelligence workspace for tracking market movers, intraday charts, side-by-side comparisons, and persistent watchlists.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express&logoColor=white" alt="Express"/>
  <img src="https://img.shields.io/badge/Chart.js-4.4-FF6384?style=flat-square&logo=chartdotjs&logoColor=white" alt="Chart.js"/>
  <img src="https://img.shields.io/badge/Tests-node%3Atest-10B981?style=flat-square" alt="node:test"/>
</p>

---

## ✨ Highlights

- **Secure Node.js API Proxy** — Keeps `STOCKDATA_API_KEY` on the server (`server/services/stockService.js`), never exposing credentials to browser code.
- **Portfolio Tracker & P&L** — Track share holdings, average cost basis, live market value, unrealized & daily P&L, and interactive Chart.js allocation breakdown persisted on the server.
- **Price Alerts Engine** — Set target price alerts (`above` / `below`), automatically evaluated on quote refreshes with instant toast notifications and triggered status badges.
- **Built-In Demo Mode** — Runs out of the box with 32 curated stocks across 6 sectors (*Technology, Finance, Automotive, Space & Aero, Energy, Healthcare*) and deterministic intraday OHLCV series.
- **Server-Side TTL Caching** — In-memory `TTLCache` (5-minute default) reduces upstream API calls and tracks hit/miss telemetry.
- **Refined Financial UI** — Clean slate & midnight obsidian themes, tabular numerals, inline SVG sparklines, day-range progress meters, live search suggestions (`/` shortcut), Chart.js timeframe modals (`1D / 1W / 1M`), and side-by-side stock comparisons.
- **Zero-Dependency Test Suite** — Fast unit and HTTP integration tests powered by Node's native `node:test` runner.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 20+**

### Installation & Run

```bash
git clone https://github.com/Prakash-Oli/StockPulse.git
cd StockPulse
npm install
npm start
```

Open **http://localhost:3000** in your browser.

For development with automatic file watching:

```bash
npm run dev
```

### Live Market Data (Optional)

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set your free API token from [StockData.org](https://www.stockdata.org/):
   ```env
   PORT=3000
   STOCKDATA_API_KEY=your_stockdata_api_key
   CACHE_TTL_MS=300000
   ```
3. Restart the server — the header status pill automatically switches from **DEMO MODE** to **LIVE FEED**.

---

## 🔌 REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service health, active mode (`demo`/`live`), uptime, and cache stats |
| `GET` | `/api/sectors` | Curated sector list and symbol counts |
| `GET` | `/api/stocks?category=popular` | Fetch quotes by sector or `?symbols=AAPL,NVDA` (`?refresh=true` bypasses cache) |
| `GET` | `/api/stocks/search?q=apple` | Search stocks by ticker, company name, or sector |
| `GET` | `/api/stocks/:ticker/intraday?range=1D` | OHLCV time series for `1D`, `1W`, or `1M` |
| `POST` | `/api/cache/clear` | Clear server-side response cache |
| `GET` | `/api/portfolio` | Portfolio positions, allocations, and P&L summary |
| `POST` | `/api/portfolio` | Add or update a holding (`{ ticker, shares, avgCost }`) |
| `DELETE` | `/api/portfolio/:ticker` | Remove a holding from portfolio |
| `GET` | `/api/alerts` | List and evaluate price alerts |
| `POST` | `/api/alerts` | Create a price alert (`{ ticker, condition, targetPrice }`) |
| `POST` | `/api/alerts/evaluate` | Re-evaluate all alerts against current quotes |
| `DELETE` | `/api/alerts/:id` | Delete a price alert |

---

## 🧪 Running Tests

```bash
npm test
```

Runs unit tests (`TTLCache`, `stockService`) and end-to-end HTTP tests against the Express app.

---

## 📁 Project Structure

```text
StockPulse/
├── api/
│   └── index.js                 # Vercel serverless adapter
├── public/
│   ├── index.html               # Semantic dashboard shell
│   ├── styles/main.css          # Light & dark design system
│   └── js/
│       ├── api.js               # REST client for /api/*
│       ├── app.js               # State, rendering, modals, keyboard shortcuts
│       ├── charts.js            # SVG sparklines & Chart.js lifecycle manager
│       └── storage.js           # Safe localStorage watchlist & theme persistence
├── server/
│   ├── index.js                 # HTTP server entrypoint & graceful shutdown
│   ├── app.js                   # Express app factory & security headers
│   ├── config.js                # Environment loader & validation
│   ├── data/demoStocks.js       # Sector catalog, quotes, and OHLCV generator
│   ├── middleware/errorHandler.js
│   ├── routes/api.js            # REST API router
│   └── services/
│       ├── cache.js             # In-memory TTL cache
│       └── stockService.js      # Market data normalization, caching, and proxy
├── tests/
│   ├── api.test.js              # Express HTTP integration tests
│   ├── cache.test.js            # TTLCache unit tests
│   └── stockService.test.js     # Stock service unit tests
├── .env.example
├── package.json
└── vercel.json
```

---

## 📄 License

Open source under the [MIT License](LICENSE). Built by [Prakash Oli](https://github.com/Prakash-Oli).
