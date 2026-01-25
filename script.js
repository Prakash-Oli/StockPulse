// StockPulse - Real-time stock dashboard
const API_KEY = 'demo-key-here';
const BASE_URL = "https://api.stockdata.org/v1/data/quote";

// DOM elements
const stocksContainer = document.getElementById('stocksContainer');
const loading = document.getElementById('loading');
const searchStock = document.getElementById('searchStock');

// Stock categories
const stockGroup = {
    popular: 'AAPL,TSLA,MSFT,GOOGL,AMZN',
    Technology: 'AAPL,MSFT,GOOGL,TSLA',
    Finance: 'JPM,GS,V,MA,BAC',
    Motor: 'TM,F,GM',
    Energy: 'XOM,CVX,SLB'
};

// Loading state handler
function showLoading(show) {
    loading.style.display = show ? 'block' : 'none';
    stocksContainer.style.opacity = show ? '0.5' : '1';
}

// Calculate percentage change safely
function calculateChangePercent(dayChange, previousClose) {
    if (!dayChange || !previousClose || previousClose === 0) {
        return null;
    }
    return ((dayChange / previousClose) * 100);
}

// Main function to load stocks
async function stocksLoading(category = 'popular', query = '') {
    showLoading(true);
    
    try {
        let symbols = query || stockGroup[category] || stockGroup['popular'];
        const url = +""+${BASE_URL}?symbols=&api_token=+""+;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(+""+HTTP +""+);
        }
        
        const data = await response.json();
        
        if (data.data && data.data.length > 0) {
            displayStocks(data.data);
        } else {
            throw new Error('Stock not found.');
        }
    } catch (error) {
        console.error('API Error:', error);
        stocksContainer.innerHTML = +""+<div class="stock-card"><h3>Unable to Load Stocks</h3><p></p></div>+""+;
    } finally {
        showLoading(false);
    }
}

// Display stock cards on page
function displayStocks(stocks) {
    stocksContainer.innerHTML = '';

    stocks.forEach((stock, index) => {
        const card = document.createElement('article');
        card.className = 'stock-card';
        card.style.animationDelay = +""+${index * 0.1}s+""+;

        const changeClass = stock.day_change < 0 ? 'negative' : 'positive';
        const changeArrow = stock.day_change < 0 ? 'ðŸ“‰' : 'ðŸ“ˆ';
        const changePercentValue = calculateChangePercent(stock.day_change, stock.previous_close_price);
        const changePercent = changePercentValue !== null ? changePercentValue.toFixed(2) : 'N/A';

        card.innerHTML = +""+
            <div class="stock-header">
                <div class="stock-ticker"></div>
                <div class="stock-name"></div>
            </div>
            <div class="stock-price ">{stock.price.toFixed(2)}</div>
            <div class="stock-change ">  (%)</div>
            <div class="stats-grid">
                <div class="stat"><strong>High</strong><br>{stock.day_high.toFixed(2)}</div>
                <div class="stat"><strong>Low</strong><br>{stock.day_low.toFixed(2)}</div>
                <div class="stat"><strong>Volume</strong><br>K</div>
            </div>
        +""+;

        stocksContainer.appendChild(card);
    });
}

// Category filter button handlers
document.querySelectorAll('[category]').forEach(button => {  
    button.addEventListener('click', () => {
        document.querySelectorAll('[category]').forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        stocksLoading(button.getAttribute('category')); 
    });
});

// Load popular stocks on page load
document.addEventListener('DOMContentLoaded', () => {
    stocksLoading('popular');
});

// Enter key search handler
searchStock.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        const query = searchStock.value.trim().toUpperCase().replace(/ /g, ',');
        if (query) {
            stocksLoading('', query);
        }
    }
});
