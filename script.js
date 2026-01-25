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

// Display stocks placeholder
function displayStocks(stocks) {
    stocksContainer.innerHTML = '';
    stocks.forEach(stock => {
        const card = document.createElement('article');
        card.className = 'stock-card';
        card.innerHTML = +""+<h3></h3><p>{stock.price}</p>+""+;
        stocksContainer.appendChild(card);
    });
}

// Load popular stocks on page load
document.addEventListener('DOMContentLoaded', () => {
    stocksLoading('popular');
});
