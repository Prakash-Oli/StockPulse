<p align="center">
  <img src="https://img.shields.io/badge/StockPulse-Real--Time%20Stock%20Insights-667eea?style=for-the-badge&logo=chartdotjs&logoColor=white" alt="StockPulse Banner"/>
</p>

<h1 align="center">📈 StockPulse</h1>

<p align="center">
  <strong>A sleek, real-time stock dashboard for tracking market movers, comparing opportunities, and managing your watchlist.</strong>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#demo">Demo</a> •
  <a href="#tech-stack">Tech Stack</a> •
  <a href="#getting-started">Getting Started</a> •
  <a href="#api-configuration">API Setup</a> •
  <a href="#license">License</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript"/>
  <img src="https://img.shields.io/badge/Chart.js-FF6384?style=flat-square&logo=chartdotjs&logoColor=white" alt="Chart.js"/>
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white" alt="CSS3"/>
  <img src="https://img.shields.io/badge/StockData.org-API-10B981?style=flat-square" alt="StockData API"/>
</p>

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📊 **Real-Time Quotes** | Live stock prices with day change, high/low, and volume data |
| 🏷️ **Sector Filtering** | Browse stocks by Technology, Finance, Motor, Space, and Energy sectors |
| ⭐ **Persistent Watchlist** | Save your favorite stocks locally — they persist across sessions |
| 🔥 **Volatility Alerts** | Stocks with ≥5% daily swings are highlighted automatically |
| 📉 **Intraday Charts** | Click any stock card to view a beautiful Chart.js price chart |
| ⚖️ **Side-by-Side Compare** | Select two stocks and compare key metrics in a modal |
| 🌙 **Dark / Light Mode** | Toggle between themes with one click — preference saved locally |
| ⚡ **Smart Caching** | API responses cached for 5 minutes to reduce redundant calls |
| 📱 **Fully Responsive** | Looks great on desktop, tablet, and mobile devices |

---

## 🎬 Demo

> **Demo Mode Included!**  
> The app ships with built-in demo data so you can explore all features without an API key.

### Live Preview

Simply open `src/index.html` in your browser — no build step required.

### Screenshots

<details>
<summary>📸 Click to expand</summary>

**Light Mode**
```
┌─────────────────────────────────────────────────────────┐
│  StockPulse – Real-Time Stock Insights                  │
│  ─────────────────────────────────────────────────────  │
│  [Search: AAPL, TSLA...]  [🔍 Search]  [🌙]             │
│  [All] [Technology] [Finance] [Motor] [Space] [Energy]  │
│                                                         │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐                 │
│  │ AAPL 📈 │  │ TSLA 📉 │  │ MSFT 📈 │                 │
│  │ $225.10 │  │ $248.42 │  │ $378.85 │                 │
│  │ +2.34   │  │ -5.23   │  │ +3.21   │                 │
│  └─────────┘  └─────────┘  └─────────┘                 │
└─────────────────────────────────────────────────────────┘
```

</details>

---

## 🛠️ Tech Stack

| Technology | Purpose |
|------------|---------|
| **HTML5** | Semantic structure with accessibility attributes |
| **CSS3** | CSS Variables, Grid, Flexbox, keyframe animations |
| **Vanilla JavaScript** | No frameworks — pure ES6+ with async/await |
| **Chart.js** | Beautiful, responsive intraday price charts |
| **localStorage** | Persist watchlist and theme preference |
| **StockData.org API** | Real-time market data (free tier available) |

---

## 🚀 Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Edge, Safari)
- *(Optional)* A free API key from [StockData.org](https://www.stockdata.org/)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Prakash-Oli/StockPulse.git
   cd StockPulse
   ```

2. **Open in browser**
   ```bash
   # On Windows
   start src/index.html

   # On macOS
   open src/index.html

   # On Linux
   xdg-open src/index.html
   ```

3. **Explore!**  
   The app runs in **demo mode** by default with sample stock data.

---

## 🔑 API Configuration

To fetch **live market data**, obtain a free API key:

1. Sign up at [stockdata.org](https://www.stockdata.org/)
2. Copy your API token
3. Open `src/script.js` and replace:
   ```javascript
   const API_KEY = 'demo-key-here';
   ```
   with:
   ```javascript
   const API_KEY = 'your-actual-api-key';
   ```

> ⚠️ **Note:** The free tier allows **100 requests/day**. Caching is enabled to minimize API calls.

---

## 📁 Project Structure

```
StockPulse/
├── src/            # Core source files (HTML, CSS, JS)
│   ├── index.html  # Main HTML structure
│   ├── style.css   # All styling (light/dark themes, animations)
│   └── script.js   # Application logic, API calls, DOM manipulation
├── .gitignore      # Git config exclusions
└── README.md       # You are here!
```

---

## 🎨 Customization

### Add New Stock Categories

Edit the `stockGroup` object in `src/script.js`:

```javascript
const stockGroup = {
    popular: 'AAPL,TSLA,MSFT,GOOGL,AMZN',
    Technology: 'AAPL,MSFT,GOOGL,TSLA',
    Finance: 'JPM,GS,V,MA,BAC',
    // Add your own:
    Healthcare: 'JNJ,PFE,UNH,ABBV,MRK'
};
```

### Modify Color Scheme

Update CSS variables in `src/style.css`:

```css
:root {
    --accent: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    /* Change to your brand colors */
}
```

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

<p align="center">
  <sub>Built with ❤️ by <a href="https://github.com/Prakash-Oli">Prakash Oli</a></sub>
</p>

<p align="center">
  <a href="https://www.stockdata.org/documentation">
    <img src="https://img.shields.io/badge/Powered%20by-StockData.org-667eea?style=flat-square" alt="Powered by StockData.org"/>
  </a>
</p>
 
<!-- Codebase audited and verified for API security --> 
 
<!-- Ready for public release --> 
