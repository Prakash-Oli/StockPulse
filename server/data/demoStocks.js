/**
 * Curated sector definitions and comprehensive demo market dataset.
 * Every ticker referenced in SECTORS is represented in DEMO_STOCKS so
 * filtering and comparison work seamlessly out of the box.
 */

export const SECTORS = {
  popular: {
    id: 'popular',
    label: 'All Movers',
    symbols: ['AAPL', 'NVDA', 'TSLA', 'MSFT', 'GOOGL', 'AMZN']
  },
  Technology: {
    id: 'Technology',
    label: 'Technology',
    symbols: ['AAPL', 'MSFT', 'GOOGL', 'NVDA', 'META']
  },
  Finance: {
    id: 'Finance',
    label: 'Finance',
    symbols: ['JPM', 'GS', 'V', 'MA', 'BAC']
  },
  Motor: {
    id: 'Motor',
    label: 'Automotive',
    symbols: ['TSLA', 'TM', 'F', 'GM', 'RIVN', 'STLA']
  },
  Space: {
    id: 'Space',
    label: 'Space & Aero',
    symbols: ['RKLB', 'SPCE', 'ASTS', 'LUNR', 'ASTR']
  },
  Energy: {
    id: 'Energy',
    label: 'Energy',
    symbols: ['XOM', 'CVX', 'SLB', 'HAL', 'BP']
  },
  Healthcare: {
    id: 'Healthcare',
    label: 'Healthcare',
    symbols: ['JNJ', 'UNH', 'LLY', 'PFE', 'ABBV']
  }
};

export const DEMO_STOCKS = {
  AAPL: {
    ticker: 'AAPL', name: 'Apple Inc.', sector: 'Technology',
    price: 228.45, day_change: 3.12, previous_close_price: 225.33,
    day_high: 229.80, day_low: 224.90, volume: 48234567
  },
  NVDA: {
    ticker: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology',
    price: 138.60, day_change: 7.12, previous_close_price: 131.48,
    day_high: 139.95, day_low: 132.10, volume: 214560120
  },
  MSFT: {
    ticker: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology',
    price: 421.85, day_change: 4.21, previous_close_price: 417.64,
    day_high: 423.40, day_low: 416.80, volume: 23456789
  },
  GOOGL: {
    ticker: 'GOOGL', name: 'Alphabet Inc.', sector: 'Technology',
    price: 176.54, day_change: 1.85, previous_close_price: 174.69,
    day_high: 177.90, day_low: 173.95, volume: 19345678
  },
  AMZN: {
    ticker: 'AMZN', name: 'Amazon.com, Inc.', sector: 'Technology',
    price: 204.30, day_change: -2.45, previous_close_price: 206.75,
    day_high: 207.10, day_low: 203.20, volume: 36567890
  },
  META: {
    ticker: 'META', name: 'Meta Platforms, Inc.', sector: 'Technology',
    price: 589.20, day_change: 11.40, previous_close_price: 577.80,
    day_high: 592.00, day_low: 579.10, volume: 14890230
  },
  JPM: {
    ticker: 'JPM', name: 'JPMorgan Chase & Co.', sector: 'Finance',
    price: 238.45, day_change: 1.89, previous_close_price: 236.56,
    day_high: 239.70, day_low: 235.80, volume: 11678901
  },
  GS: {
    ticker: 'GS', name: 'Goldman Sachs Group, Inc.', sector: 'Finance',
    price: 562.40, day_change: 6.32, previous_close_price: 556.08,
    day_high: 565.10, day_low: 554.50, volume: 2845678
  },
  V: {
    ticker: 'V', name: 'Visa Inc.', sector: 'Finance',
    price: 308.90, day_change: 1.73, previous_close_price: 307.17,
    day_high: 310.20, day_low: 306.60, volume: 6678901
  },
  MA: {
    ticker: 'MA', name: 'Mastercard Incorporated', sector: 'Finance',
    price: 518.12, day_change: 3.45, previous_close_price: 514.67,
    day_high: 520.50, day_low: 513.80, volume: 3456789
  },
  BAC: {
    ticker: 'BAC', name: 'Bank of America Corp.', sector: 'Finance',
    price: 44.76, day_change: -0.65, previous_close_price: 45.41,
    day_high: 45.55, day_low: 44.50, volume: 39678901
  },
  TSLA: {
    ticker: 'TSLA', name: 'Tesla, Inc.', sector: 'Motor',
    price: 258.42, day_change: -14.23, previous_close_price: 272.65,
    day_high: 271.20, day_low: 256.10, volume: 89345678
  },
  TM: {
    ticker: 'TM', name: 'Toyota Motor Corporation', sector: 'Motor',
    price: 184.67, day_change: 1.93, previous_close_price: 182.74,
    day_high: 185.40, day_low: 182.10, volume: 2234567
  },
  F: {
    ticker: 'F', name: 'Ford Motor Company', sector: 'Motor',
    price: 11.45, day_change: -0.23, previous_close_price: 11.68,
    day_high: 11.72, day_low: 11.30, volume: 56789012
  },
  GM: {
    ticker: 'GM', name: 'General Motors Company', sector: 'Motor',
    price: 52.67, day_change: 0.99, previous_close_price: 51.68,
    day_high: 53.20, day_low: 51.50, volume: 18456789
  },
  RIVN: {
    ticker: 'RIVN', name: 'Rivian Automotive, Inc.', sector: 'Motor',
    price: 12.18, day_change: -0.81, previous_close_price: 12.99,
    day_high: 13.05, day_low: 12.02, volume: 41230450
  },
  STLA: {
    ticker: 'STLA', name: 'Stellantis N.V.', sector: 'Motor',
    price: 14.32, day_change: 0.28, previous_close_price: 14.04,
    day_high: 14.48, day_low: 13.98, volume: 15920300
  },
  RKLB: {
    ticker: 'RKLB', name: 'Rocket Lab USA, Inc.', sector: 'Space',
    price: 24.56, day_change: 1.48, previous_close_price: 23.08,
    day_high: 25.10, day_low: 23.25, volume: 18678901
  },
  SPCE: {
    ticker: 'SPCE', name: 'Virgin Galactic Holdings', sector: 'Space',
    price: 6.12, day_change: -0.39, previous_close_price: 6.51,
    day_high: 6.45, day_low: 6.01, volume: 8345678
  },
  ASTS: {
    ticker: 'ASTS', name: 'AST SpaceMobile, Inc.', sector: 'Space',
    price: 26.84, day_change: 1.92, previous_close_price: 24.92,
    day_high: 27.40, day_low: 25.10, volume: 12450110
  },
  LUNR: {
    ticker: 'LUNR', name: 'Intuitive Machines, Inc.', sector: 'Space',
    price: 15.90, day_change: 0.72, previous_close_price: 15.18,
    day_high: 16.25, day_low: 15.15, volume: 9823400
  },
  ASTR: {
    ticker: 'ASTR', name: 'Astra Space, Inc.', sector: 'Space',
    price: 1.84, day_change: -0.06, previous_close_price: 1.90,
    day_high: 1.92, day_low: 1.80, volume: 2150400
  },
  XOM: {
    ticker: 'XOM', name: 'Exxon Mobil Corporation', sector: 'Energy',
    price: 118.34, day_change: 1.56, previous_close_price: 116.78,
    day_high: 119.20, day_low: 116.80, volume: 19456789
  },
  CVX: {
    ticker: 'CVX', name: 'Chevron Corporation', sector: 'Energy',
    price: 156.78, day_change: 2.34, previous_close_price: 154.44,
    day_high: 158.10, day_low: 154.20, volume: 11456789
  },
  SLB: {
    ticker: 'SLB', name: 'SLB (Schlumberger)', sector: 'Energy',
    price: 43.92, day_change: -0.58, previous_close_price: 44.50,
    day_high: 44.65, day_low: 43.60, volume: 10982340
  },
  HAL: {
    ticker: 'HAL', name: 'Halliburton Company', sector: 'Energy',
    price: 29.85, day_change: 0.44, previous_close_price: 29.41,
    day_high: 30.15, day_low: 29.30, volume: 9120400
  },
  BP: {
    ticker: 'BP', name: 'BP p.l.c.', sector: 'Energy',
    price: 31.64, day_change: -0.19, previous_close_price: 31.83,
    day_high: 32.02, day_low: 31.48, volume: 8420900
  },
  JNJ: {
    ticker: 'JNJ', name: 'Johnson & Johnson', sector: 'Healthcare',
    price: 154.22, day_change: 0.95, previous_close_price: 153.27,
    day_high: 155.00, day_low: 152.90, volume: 7812340
  },
  UNH: {
    ticker: 'UNH', name: 'UnitedHealth Group Inc.', sector: 'Healthcare',
    price: 548.10, day_change: -6.40, previous_close_price: 554.50,
    day_high: 556.00, day_low: 545.20, volume: 4120500
  },
  LLY: {
    ticker: 'LLY', name: 'Eli Lilly and Company', sector: 'Healthcare',
    price: 812.40, day_change: 18.60, previous_close_price: 793.80,
    day_high: 818.00, day_low: 795.10, volume: 3670900
  },
  PFE: {
    ticker: 'PFE', name: 'Pfizer Inc.', sector: 'Healthcare',
    price: 26.74, day_change: 0.18, previous_close_price: 26.56,
    day_high: 26.95, day_low: 26.40, volume: 28450100
  },
  ABBV: {
    ticker: 'ABBV', name: 'AbbVie Inc.', sector: 'Healthcare',
    price: 186.55, day_change: 2.15, previous_close_price: 184.40,
    day_high: 187.40, day_low: 183.90, volume: 5912300
  }
};

/**
 * Simple deterministic PRNG seeded by ticker + range so sparklines and
 * charts stay consistent and realistic across requests.
 */
function hashSeed(input) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRng(seedStr) {
  let state = hashSeed(seedStr) || 1;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const RANGE_CONFIG = {
  '1D': { points: 24, stepMinutes: 15, volatilityScale: 0.012 },
  '1W': { points: 28, stepMinutes: 360, volatilityScale: 0.03 },
  '1M': { points: 30, stepMinutes: 1440, volatilityScale: 0.06 }
};

/**
 * Generate a deterministic OHLCV series ending at the stock's current price.
 * @param {string} ticker
 * @param {number} currentPrice
 * @param {number} previousClose
 * @param {'1D' | '1W' | '1M'} [range='1D']
 * @param {Date} [now=new Date()]
 */
export function generateDeterministicSeries(
  ticker,
  currentPrice,
  previousClose,
  range = '1D',
  now = new Date()
) {
  const cfg = RANGE_CONFIG[range] || RANGE_CONFIG['1D'];
  const rng = createRng(`${ticker}:${range}`);
  const startPrice = range === '1D' && previousClose > 0
    ? previousClose
    : currentPrice * (1 + (rng() - 0.5) * cfg.volatilityScale);

  const series = [];
  const totalSteps = cfg.points;

  for (let i = 0; i < totalSteps; i += 1) {
    const progress = totalSteps === 1 ? 1 : i / (totalSteps - 1);
    const trendPrice = startPrice + (currentPrice - startPrice) * progress;
    const envelope = Math.sin(progress * Math.PI);
    const wave = (rng() - 0.5) * currentPrice * cfg.volatilityScale * (0.4 + envelope);
    const close = i === totalSteps - 1 ? currentPrice : Math.max(0.01, trendPrice + wave);

    const spread = Math.max(0.02, currentPrice * 0.003 * (0.5 + rng()));
    const open = i === 0 ? startPrice : series[i - 1].close;
    const high = Math.max(open, close) + spread * rng();
    const low = Math.max(0.01, Math.min(open, close) - spread * rng());
    const timestamp = new Date(now.getTime() - (totalSteps - 1 - i) * cfg.stepMinutes * 60_000);

    series.push({
      datetime: timestamp.toISOString(),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Math.floor((rng() * 0.8 + 0.4) * 500_000)
    });
  }

  return series;
}
