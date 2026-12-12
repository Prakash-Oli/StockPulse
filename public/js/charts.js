let activeChartInstance = null;
let allocationChartInstance = null;

const ALLOCATION_PALETTE = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#f43f5e'
];

/**
 * Render a smooth inline SVG sparkline for stock cards.
 * @param {number[]} values
 * @param {boolean} isGain
 * @param {string} ticker
 * @returns {string}
 */
export function buildSparklineSvg(values, isGain, ticker) {
  if (!Array.isArray(values) || values.length < 2) {
    return '';
  }

  const width = 112;
  const height = 40;
  const pad = 3;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const points = values.map((val, idx) => {
    const x = pad + (idx / (values.length - 1)) * (width - pad * 2);
    const y = height - pad - ((val - min) / span) * (height - pad * 2);
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });

  const linePath = points
    .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1][0]} ${height} L ${points[0][0]} ${height} Z`;

  const stroke = isGain ? 'var(--gain)' : 'var(--loss)';
  const gradId = `spark-grad-${ticker.replace(/[^A-Z0-9]/gi, '')}`;

  return `
    <svg class="sparkline-box" viewBox="0 0 ${width} ${height}" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${isGain ? '#10b981' : '#f43f5e'}" stop-opacity="0.28" />
          <stop offset="100%" stop-color="${isGain ? '#10b981' : '#f43f5e'}" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#${gradId})" />
      <path d="${linePath}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `;
}

/**
 * Render an interactive Chart.js price line chart inside the modal canvas.
 */
export function renderDetailChart(canvas, series, isGain, range) {
  if (activeChartInstance) {
    activeChartInstance.destroy();
    activeChartInstance = null;
  }

  if (typeof window.Chart !== 'function' || !canvas) {
    return;
  }

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const strokeColor = isGain ? (isDark ? '#34d399' : '#059669') : (isDark ? '#fb7185' : '#e11d48');
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.06)';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 280);
  gradient.addColorStop(0, isGain ? 'rgba(16, 185, 129, 0.25)' : 'rgba(244, 63, 94, 0.25)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

  const labels = series.map((point) => {
    const dt = new Date(point.datetime);
    return range === '1D'
      ? dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : dt.toLocaleDateString([], { month: 'short', day: 'numeric' });
  });

  activeChartInstance = new window.Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Price ($)',
          data: series.map((p) => p.close),
          borderColor: strokeColor,
          backgroundColor: gradient,
          borderWidth: 2.2,
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: strokeColor,
          fill: true,
          tension: 0.32
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark ? '#1e293b' : '#0f172a',
          titleColor: '#f8fafc',
          bodyColor: '#f8fafc',
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (item) => ` $${Number(item.parsed.y).toFixed(2)}`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tickColor, maxTicksLimit: 6, font: { size: 11 } }
        },
        y: {
          grid: { color: gridColor },
          ticks: {
            color: tickColor,
            font: { size: 11 },
            callback: (val) => `$${Number(val).toFixed(2)}`
          }
        }
      }
    }
  });
}

/**
 * Render portfolio allocation doughnut chart using Chart.js.
 */
export function renderAllocationChart(canvas, positions) {
  if (allocationChartInstance) {
    allocationChartInstance.destroy();
    allocationChartInstance = null;
  }

  if (typeof window.Chart !== 'function' || !canvas || !positions || positions.length === 0) {
    return [];
  }

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const colors = positions.map((_, i) => ALLOCATION_PALETTE[i % ALLOCATION_PALETTE.length]);

  allocationChartInstance = new window.Chart(canvas.getContext('2d'), {
    type: 'doughnut',
    data: {
      labels: positions.map((p) => p.ticker),
      datasets: [
        {
          data: positions.map((p) => p.marketValue),
          backgroundColor: colors,
          borderColor: isDark ? '#0f172a' : '#ffffff',
          borderWidth: 2.5,
          hoverOffset: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark ? '#1e293b' : '#0f172a',
          titleColor: '#f8fafc',
          bodyColor: '#f8fafc',
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => {
              const pos = positions[ctx.dataIndex];
              return ` $${pos.marketValue.toLocaleString()} (${pos.allocationPercent.toFixed(1)}%)`;
            }
          }
        }
      }
    }
  });

  return positions.map((p, i) => ({
    ticker: p.ticker,
    allocationPercent: p.allocationPercent,
    color: colors[i]
  }));
}

export function destroyActiveChart() {
  if (activeChartInstance) {
    activeChartInstance.destroy();
    activeChartInstance = null;
  }
}
