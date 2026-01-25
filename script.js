// StockPulse - Real-time stock dashboard
const API_KEY = 'demo-key-here';
const BASE_URL = "https://api.stockdata.org/v1/data/quote";

// DOM elements
const stocksContainer = document.getElementById('stocksContainer');
const searchStock = document.getElementById('searchStock');

// Stock categories
const stockGroup = {
    popular: 'AAPL,TSLA,MSFT,GOOGL,AMZN',
    Technology: 'AAPL,MSFT,GOOGL,TSLA',
    Finance: 'JPM,GS,V,MA,BAC',
    Motor: 'TM,F,GM',
    Energy: 'XOM,CVX,SLB'
};

console.log('StockPulse initialized with stock groups');
