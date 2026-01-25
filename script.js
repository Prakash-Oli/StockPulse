// âš ï¸ For portfolio demo: Use environment variables or a demo key
// Real deployment: Set STOCKDATA_API_KEY in Vercel/Netlify environment vars
// SECURITY: Never commit API keys to Git!
const API_KEY = (typeof process !== 'undefined' && process.env && process.env.STOCKDATA_API_KEY) 
    ? process.env.STOCKDATA_API_KEY 
    : (window.STOCKDATA_API_KEY || 'demo-key-here');

const BASE_URL = "https://api.stockdata.org/v1/data/quote";
const INTRADAY_URL = "https://api.stockdata.org/v1/data/intraday";
const WATCHLIST_KEY = "stockpulse_watchlist";
const THEME_KEY = "stockpulse_theme";

// Demo mode flag
const IS_DEMO_MODE = API_KEY === 'demo-key-here' || !API_KEY || API_KEY.length < 10;

// Demo stock data for portfolio showcase (works without API key)
const DEMO_STOCKS = {
    'AAPL': {
        ticker: 'AAPL', name: 'Apple Inc.', price: 225.10, day_change: 2.34,
        previous_close_price: 222.76, day_high: 226.50, day_low: 223.80,
        volume: 45234567, last_trade_time: new Date().toISOString()
    },
    'TSLA': {
        ticker: 'TSLA', name: 'Tesla, Inc.', price: 248.42, day_change: -5.23,
        previous_close_price: 253.65, day_high: 251.20, day_low: 246.10,
        volume: 78345678, last_trade_time: new Date().toISOString()
    },
    'MSFT': {
        ticker: 'MSFT', name: 'Microsoft Corporation', price: 378.85, day_change: 3.21,
        previous_close_price: 375.64, day_high: 380.10, day_low: 376.50,
        volume: 23456789, last_trade_time: new Date().toISOString()
    },
    'GOOGL': {
        ticker: 'GOOGL', name: 'Alphabet Inc.', price: 142.56, day_change: 1.45,
        previous_close_price: 141.11, day_high: 143.20, day_low: 141.80,
        volume: 12345678, last_trade_time: new Date().toISOString()
    },
    'AMZN': {
        ticker: 'AMZN', name: 'Amazon.com Inc.', price: 151.23, day_change: -2.10,
        previous_close_price: 153.33, day_high: 152.50, day_low: 150.10,
        volume: 34567890, last_trade_time: new Date().toISOString()
    },
    'JPM': {
        ticker: 'JPM', name: 'JPMorgan Chase & Co.', price: 168.45, day_change: 0.89,
        previous_close_price: 167.56, day_high: 169.20, day_low: 167.80,
        volume: 15678901, last_trade_time: new Date().toISOString()
    },
    'GS': {
        ticker: 'GS', name: 'Goldman Sachs Group Inc.', price: 425.67, day_change: 4.32,
        previous_close_price: 421.35, day_high: 428.10, day_low: 423.50,
        volume: 2345678, last_trade_time: new Date().toISOString()
    },
    'V': {
        ticker: 'V', name: 'Visa Inc.', price: 278.90, day_change: 1.23,
        previous_close_price: 277.67, day_high: 280.20, day_low: 278.10,
        volume: 5678901, last_trade_time: new Date().toISOString()
    },
    'MA': {
        ticker: 'MA', name: 'Mastercard Incorporated', price: 445.12, day_change: 2.45,
        previous_close_price: 442.67, day_high: 447.50, day_low: 443.80,
        volume: 3456789, last_trade_time: new Date().toISOString()
    },
    'BAC': {
        ticker: 'BAC', name: 'Bank of America Corp', price: 38.76, day_change: -0.45,
        previous_close_price: 39.21, day_high: 39.10, day_low: 38.50,
        volume: 45678901, last_trade_time: new Date().toISOString()
    },
    'TM': {
        ticker: 'TM', name: 'Toyota Motor Corporation', price: 245.67, day_change: 1.23,
        previous_close_price: 244.44, day_high: 247.20, day_low: 245.10,
        volume: 1234567, last_trade_time: new Date().toISOString()
    },
    'F': {
        ticker: 'F', name: 'Ford Motor Company', price: 12.45, day_change: -0.23,
        previous_close_price: 12.68, day_high: 12.60, day_low: 12.30,
        volume: 56789012, last_trade_time: new Date().toISOString()
    },
    'GM': {
        ticker: 'GM', name: 'General Motors Company', price: 45.67, day_change: 0.89,
        previous_close_price: 44.78, day_high: 46.20, day_low: 45.10,
        volume: 23456789, last_trade_time: new Date().toISOString()
    },
    'XOM': {
        ticker: 'XOM', name: 'Exxon Mobil Corporation', price: 112.34, day_change: 1.56,
        previous_close_price: 110.78, day_high: 113.20, day_low: 111.80,
        volume: 34567890, last_trade_time: new Date().toISOString()
    },
    'CVX': {
        ticker: 'CVX', name: 'Chevron Corporation', price: 156.78, day_change: 2.34,
        previous_close_price: 154.44, day_high: 158.10, day_low: 156.20,
        volume: 23456789, last_trade_time: new Date().toISOString()
    },
    'SPCE': {
        ticker: 'SPCE', name: 'Virgin Galactic Holdings', price: 1.89, day_change: -0.12,
        previous_close_price: 2.01, day_high: 1.95, day_low: 1.85,
        volume: 12345678, last_trade_time: new Date().toISOString()
    },
    'RKLB': {
        ticker: 'RKLB', name: 'Rocket Lab USA, Inc.', price: 4.56, day_change: 0.23,
        previous_close_price: 4.33, day_high: 4.70, day_low: 4.50,
        volume: 5678901, last_trade_time: new Date().toISOString()
    }
};

// Generate demo intraday data for charts
function generateDemoIntradayData(ticker, periods = 20) {
    const basePrice = DEMO_STOCKS[ticker]?.price || 100;
    const data = [];
    const now = new Date();
    
    for (let i = periods - 1; i >= 0; i--) {
        const time = new Date(now.getTime() - i * 60000); // 1 minute intervals
        const variation = (Math.random() - 0.5) * 2; // -1 to +1
        const close = basePrice + variation;
        data.push({
            datetime: time.toISOString(),
            close: parseFloat(close.toFixed(2)),
            open: parseFloat((close - Math.random() * 0.5).toFixed(2)),
            high: parseFloat((close + Math.random() * 0.5).toFixed(2)),
            low: parseFloat((close - Math.random() * 0.5).toFixed(2)),
            volume: Math.floor(Math.random() * 1000000) + 100000
        });
    }
    return data;
}

// Get demo stock data by symbols
function getDemoStocks(symbols) {
    const symbolArray = symbols.split(',').map(s => s.trim().toUpperCase());
    const stocks = symbolArray
        .map(symbol => DEMO_STOCKS[symbol])
        .filter(stock => stock !== undefined);
    
    return {
        data: stocks,
        message: stocks.length > 0 ? 'Success' : 'No demo data available for these symbols'
    };
}

// API cache (in-memory)
let apiCache = {};

//DOM elements.
const stocksContainer = document.getElementById('stocksContainer');
const loading = document.getElementById('loading');
const searchStock = document.getElementById('searchStock');
const themeToggle = document.getElementById('themeToggle');
const compareButton = document.getElementById('compareButton');
const clearCacheButton = document.getElementById('clearCacheButton');
const chartModal = document.getElementById('chartModal');
const compareModal = document.getElementById('compareModal');

const stockGroup = {
    popular: 'AAPL,TSLA,MSFT,GOOGL,AMZN',
    Technology: 'AAPL,MSFT,GOOGL,TSLA',
    Finance: 'JPM,GS,V,MA,BAC',
    Motor: 'TM,F,GM,HOG,STLA,RIVN',
    Space: 'SPCE,RKLB,ASTR,ASTS,LUNR',
    Energy: 'XOM,CVX,SLB,HAL,BP'
};


// Helper functions for watchlist
function loadWatchlist() {
    try {
        const stored = localStorage.getItem(WATCHLIST_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch (error) {
        console.error('Error loading watchlist:', error);
        return [];
    }
}

function saveWatchlist(list) {
    try {
        localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list));
    } catch (error) {
        console.error('Error saving watchlist:', error);
    }
}

// Helper function to calculate percentage change safely
function calculateChangePercent(dayChange, previousClose) {
    if (!dayChange || !previousClose || previousClose === 0) {
        return null;
    }
    return ((dayChange / previousClose) * 100);
}

// Initialize theme on load
function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    const isDark = savedTheme === 'dark';
    document.body.classList.toggle('dark', isDark);
    themeToggle.textContent = isDark ? 'â˜€ï¸' : 'ðŸŒ™';
}

// Toggle theme
function toggleTheme() {
    const isDark = document.body.classList.toggle('dark');
    themeToggle.textContent = isDark ? 'â˜€ï¸' : 'ðŸŒ™';
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
}

// Clear API cache
function clearCache() {
    apiCache = {};
    alert('Cache cleared!');
}

// Check cache for valid data
function getCachedData(symbols) {
    const cacheKey = symbols + new Date().toDateString();
    const cached = apiCache[cacheKey];
    if (cached && (Date.now() - cached.timestamp < 300000)) { // 5 minutes
        return cached.data;
    }
    return null;
}

// Store data in cache
function setCachedData(symbols, data) {
    const cacheKey = symbols + new Date().toDateString();
    apiCache[cacheKey] = {
        data: data,
        timestamp: Date.now()
    };
}

// Stocks loaded with page loaded.
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    stocksLoading('popular');
    
    // Theme toggle handler
    themeToggle.addEventListener('click', toggleTheme);
    
    // Clear cache handler
    clearCacheButton.addEventListener('click', clearCache);
    
    // Modal close handlers
    document.getElementById('closeModal').addEventListener('click', () => {
        chartModal.style.display = 'none';
    });
    
    document.getElementById('closeCompareModal').addEventListener('click', () => {
        compareModal.style.display = 'none';
    });
    
    // Close modals on overlay click
    chartModal.addEventListener('click', (e) => {
        if (e.target === chartModal) {
            chartModal.style.display = 'none';
        }
    });
    
    compareModal.addEventListener('click', (e) => {
        if (e.target === compareModal) {
            compareModal.style.display = 'none';
        }
    });
    
    // Compare button handler
    compareButton.addEventListener('click', openCompareModal);
    
    // Initialize compare button state
    updateCompareButton();
});

//Main function to data and show stocks

async function stocksLoading(category = 'popular', query = '', useCache = true) {
    showLoading(true);
    let tryAgainButton = null;
    let isCached = false;

    try {
        // Determine symbols to query: from category, watchlist, or search input
        let symbols;
        if (category === 'watchlist') {
            const watchlist = loadWatchlist();
            if (watchlist.length === 0) {
                stocksContainer.innerHTML = `
                    <div class="stock-card" style="grid-column: 1/-1; text-align: center; padding: 2rem;">
                        <h3>No stocks in watchlist yet</h3>
                        <p>Add stocks to your watchlist by clicking the "â­ Watchlist" button on any stock card.</p>
                    </div>
                `;
                showLoading(false);
                return;
            }
            symbols = watchlist.join(',');
        } else {
            symbols = query || stockGroup[category] || stockGroup['popular'];
        }

        // Check cache first
        let data;
        if (useCache) {
            const cachedData = getCachedData(symbols);
            if (cachedData) {
                data = cachedData;
                isCached = true;
            }
        }

        // If not cached, fetch from API or use demo data
        if (!data) {
            if (IS_DEMO_MODE) {
                // Use demo data for portfolio showcase
                console.log('ðŸ“Š Demo Mode: Using demo stock data');
                data = getDemoStocks(symbols);
                
                // Cache demo data
                if (useCache && data.data && data.data.length > 0) {
                    setCachedData(symbols, data);
                }
            } else {
                // Build URL for the stock data api
                const url = `${BASE_URL}?symbols=${encodeURIComponent(symbols)}&api_token=${API_KEY}`;

                // Fetching data 
                const response = await fetch(url);
                
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                
                data = await response.json();

                // Check for API error messages
                if (data.errors || data.message) {
                    const errorMsg = data.errors ? JSON.stringify(data.errors) : data.message;
                    throw new Error(errorMsg);
                }

                // Cache the data
                if (useCache && data.data && data.data.length > 0) {
                    setCachedData(symbols, data);
                }
            }
        }

        if (data.data && data.data.length > 0) {
            displayStocks(data.data, isCached);
        } else {
            throw new Error(data.message || 'Stock not found.');
        }
    } catch (error) {
        console.error('API Error:', error);
        stocksContainer.innerHTML = `
            <div class="stock-card" style="grid-column: 1/-1; text-align: center; padding: 2rem; max-width: 600px; margin: 0 auto;">
                <h3>Unable to Load Stocks</h3>
                <p>The free API tier may have hit a request limit, or the network may be down.</p>
                <p style="margin-top: 1rem; color: #666; font-size: 0.9rem;"><strong>Error:</strong> ${error.message}</p>
                <button id="tryAgainBtn" onclick="stocksLoading('popular')" style="margin-top: 1.5rem;">Try Again</button>
            </div>
        `;
        tryAgainButton = document.getElementById('tryAgainBtn');
        if (tryAgainButton) {
            tryAgainButton.disabled = false;
        }
    } finally {
        showLoading(false);
    }
}


// Display stock cards on page
function displayStocks(stocks, isCached = false) {
    stocksContainer.innerHTML = '';
    const watchlist = loadWatchlist();

    stocks.forEach((stock, index) => {
        const card = document.createElement('article');
        card.className = 'stock-card';
        card.style.animationDelay = `${index * 0.1}s`;

        const changeClass = stock.day_change < 0 ? 'negative' : 'positive';
        const changeArrow = stock.day_change < 0 ? 'ðŸ“‰' : 'ðŸ“ˆ';
        
        // Calculate percentage change safely
        const changePercentValue = calculateChangePercent(stock.day_change, stock.previous_close_price);
        const changePercent = changePercentValue !== null ? changePercentValue.toFixed(2) : 'N/A';
        
        // Check for high volatility (>= 5% absolute change)
        const isHighVolatility = changePercentValue !== null && Math.abs(changePercentValue) >= 5;
        if (isHighVolatility) {
            card.classList.add('high-volatility');
        }

        // Check if stock is in watchlist
        const isInWatchlist = watchlist.includes(stock.ticker);
        const watchlistButtonText = isInWatchlist ? 'â­ In Watchlist' : 'â­ Watchlist';
        const watchlistButtonClass = isInWatchlist ? 'watchlist-button in-watchlist' : 'watchlist-button';

        card.innerHTML = `
            ${isCached ? '<span class="cached-badge">ðŸ“Š Cached data</span>' : ''}
            <input type="checkbox" class="compare-checkbox" data-ticker="${stock.ticker}" onchange="updateCompareButton()">
            <div class="stock-header">
                <div class="stock-ticker">
                    ${stock.ticker}
                    ${isHighVolatility ? '<span class="vol-badge">High Volatility</span>' : ''}
                </div>
                <div class="stock-name">${stock.name}</div>
            </div>
            <div class="stock-price ${changeClass}">$${stock.price.toFixed(2)}</div>
            <div class="stock-change ${changeClass}">${changeArrow} ${stock.day_change.toFixed(2)} (${changePercent}%)</div>
            <div class="stats-grid">
                <div class="stat"><strong>High</strong><br>$${stock.day_high.toFixed(2)}</div>
                <div class="stat"><strong>Low</strong><br>$${stock.day_low.toFixed(2)}</div>
                <div class="stat"><strong>Volume</strong><br>${(stock.volume / 1000).toFixed(0)}K</div>
            </div>
            <div style="font-size: 0.8rem; color: #666;">
                Updated: ${new Date(stock.last_trade_time).toLocaleString()}
            </div>
            <button class="${watchlistButtonClass}" data-ticker="${stock.ticker}">${watchlistButtonText}</button>
        `;
        
        // Add click handler for card (for historical charts)
        card.addEventListener('click', (e) => {
            // Don't trigger if clicking the watchlist button or checkbox
            if (e.target.classList.contains('watchlist-button') || 
                e.target.classList.contains('compare-checkbox') ||
                e.target.type === 'checkbox') {
                return;
            }
            fetchHistoricalData(stock.ticker, stock);
        });

        // Add watchlist button handler
        const watchlistButton = card.querySelector('.watchlist-button');
        watchlistButton.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent card click
            toggleWatchlist(stock.ticker, watchlistButton);
        });

        stocksContainer.appendChild(card);
    });
}

// Toggle watchlist for a ticker
function toggleWatchlist(ticker, buttonElement) {
    const watchlist = loadWatchlist();
    const index = watchlist.indexOf(ticker);
    
    if (index > -1) {
        // Remove from watchlist
        watchlist.splice(index, 1);
        buttonElement.textContent = 'â­ Watchlist';
        buttonElement.classList.remove('in-watchlist');
    } else {
        // Add to watchlist
        watchlist.push(ticker);
        buttonElement.textContent = 'â­ In Watchlist';
        buttonElement.classList.add('in-watchlist');
    }
    
    saveWatchlist(watchlist);
}


// Loading Page 
function showLoading(show) {
    loading.style.display = show ? 'block' : 'none';
    stocksContainer.style.opacity = show ? '0.5' : '1';
}



// Added Category filter Buttons 
document.querySelectorAll('[category]').forEach(button => {  
    button.addEventListener('click', () => {
        document.querySelectorAll('[category]').forEach(button2 => button2.classList.remove('active'));
        button.classList.add('active');
        stocksLoading(button.getAttribute('category')); 
    });
});




// Fetch historical data and display chart
async function fetchHistoricalData(ticker, stockData) {
    showLoading(true);
    const modalContent = document.getElementById('modalContent');
    
    try {
        let chartData, labels;
        
        if (IS_DEMO_MODE) {
            // Use demo intraday data
            console.log('ðŸ“Š Demo Mode: Using demo chart data');
            const demoData = generateDemoIntradayData(ticker, 20);
            chartData = demoData.map(d => d.close);
            labels = demoData.map(d => new Date(d.datetime).toLocaleTimeString());
        } else {
            const url = `${INTRADAY_URL}?symbols=${ticker}&interval=1min&outputsize=20&api_token=${API_KEY}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.errors || data.message) {
                throw new Error(data.errors ? JSON.stringify(data.errors) : data.message);
            }
            
            if (!data.data || data.data.length === 0) {
                throw new Error('No historical data available');
            }
            
            // Prepare chart data
            chartData = data.data.map(d => d.close);
            labels = data.data.map(d => new Date(d.datetime).toLocaleTimeString());
        }
        
        if (chartData && chartData.length > 0) {
            
            // Display modal
            modalContent.innerHTML = `
                <h2>${ticker} - ${stockData.name}</h2>
                <p style="font-size: 1.5rem; margin: 1rem 0; color: ${stockData.day_change < 0 ? '#dc2626' : '#16a34a'}">
                    $${stockData.price.toFixed(2)}
                </p>
                <div class="chart-container">
                    <canvas id="stockChart"></canvas>
                </div>
            `;
            
            chartModal.style.display = 'flex';
            
            // Create chart
            const ctx = document.getElementById('stockChart').getContext('2d');
            new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Price',
                        data: chartData,
                        borderColor: stockData.day_change < 0 ? '#dc2626' : '#16a34a',
                        backgroundColor: stockData.day_change < 0 ? 'rgba(220, 38, 38, 0.1)' : 'rgba(22, 163, 74, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: false
                        }
                    }
                }
            });
        } else {
            throw new Error('No historical data available');
        }
    } catch (error) {
        console.error('Chart Error:', error);
        modalContent.innerHTML = `
            <h2>${ticker}</h2>
            <p style="color: #dc2626; margin: 1rem 0;">Unable to load historical data.</p>
            <p style="color: #666; font-size: 0.9rem;">${error.message}</p>
        `;
        chartModal.style.display = 'flex';
    } finally {
        showLoading(false);
    }
}

// Update compare button text
function updateCompareButton() {
    const checked = document.querySelectorAll('.compare-checkbox:checked');
    const count = checked.length;
    compareButton.textContent = `Compare Selected (${count}/2)`;
    compareButton.disabled = count !== 2;
}

// Make updateCompareButton globally available for inline handlers
window.updateCompareButton = updateCompareButton;

// Open comparison modal
async function openCompareModal() {
    const checked = document.querySelectorAll('.compare-checkbox:checked');
    if (checked.length !== 2) {
        alert('Please select exactly 2 stocks to compare');
        return;
    }
    
    const tickers = Array.from(checked).map(cb => cb.dataset.ticker);
    showLoading(true);
    
    try {
        let stock1, stock2;
        
        if (IS_DEMO_MODE) {
            // Use demo data
            console.log('ðŸ“Š Demo Mode: Using demo comparison data');
            const demoData = getDemoStocks(tickers.join(','));
            if (demoData.data && demoData.data.length === 2) {
                [stock1, stock2] = demoData.data;
            } else {
                throw new Error('Demo data not available for selected stocks');
            }
        } else {
            const url = `${BASE_URL}?symbols=${tickers.join(',')}&api_token=${API_KEY}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.errors || data.message) {
                throw new Error(data.errors ? JSON.stringify(data.errors) : data.message);
            }
            
            if (!data.data || data.data.length !== 2) {
                throw new Error('Failed to fetch comparison data');
            }
            
            [stock1, stock2] = data.data;
        }
        
        if (stock1 && stock2) {
            const changeClass1 = stock1.day_change < 0 ? 'negative' : 'positive';
            const changeClass2 = stock2.day_change < 0 ? 'negative' : 'positive';
            const changePercent1 = calculateChangePercent(stock1.day_change, stock1.previous_close_price);
            const changePercent2 = calculateChangePercent(stock2.day_change, stock2.previous_close_price);
            
            document.getElementById('compareContent').innerHTML = `
                <h2>Stock Comparison</h2>
                <div class="compare-grid">
                    <div class="compare-item">
                        <h3>${stock1.ticker}</h3>
                        <p style="color: var(--text-secondary); margin-bottom: 1rem;">${stock1.name}</p>
                        <div class="stock-price ${changeClass1}" style="font-size: 2rem; margin: 1rem 0;">
                            $${stock1.price.toFixed(2)}
                        </div>
                        <div class="stock-change ${changeClass1}" style="margin: 0.5rem 0;">
                            ${stock1.day_change < 0 ? 'ðŸ“‰' : 'ðŸ“ˆ'} ${stock1.day_change.toFixed(2)} 
                            (${changePercent1 !== null ? changePercent1.toFixed(2) : 'N/A'}%)
                        </div>
                        <div class="stats-grid" style="margin-top: 1rem;">
                            <div class="stat"><strong>High</strong><br>$${stock1.day_high.toFixed(2)}</div>
                            <div class="stat"><strong>Low</strong><br>$${stock1.day_low.toFixed(2)}</div>
                            <div class="stat"><strong>Volume</strong><br>${(stock1.volume / 1000).toFixed(0)}K</div>
                        </div>
                    </div>
                    <div class="compare-item">
                        <h3>${stock2.ticker}</h3>
                        <p style="color: var(--text-secondary); margin-bottom: 1rem;">${stock2.name}</p>
                        <div class="stock-price ${changeClass2}" style="font-size: 2rem; margin: 1rem 0;">
                            $${stock2.price.toFixed(2)}
                        </div>
                        <div class="stock-change ${changeClass2}" style="margin: 0.5rem 0;">
                            ${stock2.day_change < 0 ? 'ðŸ“‰' : 'ðŸ“ˆ'} ${stock2.day_change.toFixed(2)} 
                            (${changePercent2 !== null ? changePercent2.toFixed(2) : 'N/A'}%)
                        </div>
                        <div class="stats-grid" style="margin-top: 1rem;">
                            <div class="stat"><strong>High</strong><br>$${stock2.day_high.toFixed(2)}</div>
                            <div class="stat"><strong>Low</strong><br>$${stock2.day_low.toFixed(2)}</div>
                            <div class="stat"><strong>Volume</strong><br>${(stock2.volume / 1000).toFixed(0)}K</div>
                        </div>
                    </div>
                </div>
            `;
            
            compareModal.style.display = 'flex';
            
            // Clear checkboxes
            checked.forEach(cb => cb.checked = false);
            updateCompareButton();
        } else {
            throw new Error('Failed to fetch comparison data');
        }
    } catch (error) {
        console.error('Compare Error:', error);
        document.getElementById('compareContent').innerHTML = `
            <h2>Comparison Error</h2>
            <p style="color: #dc2626; margin: 1rem 0;">Unable to load comparison data.</p>
            <p style="color: #666; font-size: 0.9rem;">${error.message}</p>
        `;
        compareModal.style.display = 'flex';
    } finally {
        showLoading(false);
    }
}

// Stock searching starts when enter key is pressed.
searchStock.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        const query = searchStock.value.trim().toUpperCase().replace(/ /g, ',');
        if (query) {
            stocksLoading('', query);
        }
    }
});

