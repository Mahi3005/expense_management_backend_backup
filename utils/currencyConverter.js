const axios = require('axios');

exports.convertCurrency = async (amount, fromCurrency, toCurrency) => {
  try {
    if (fromCurrency === toCurrency) return amount;

    // Use the real API from the PDF
    const response = await axios.get(`https://api.exchangerate-api.com/v4/latest/${fromCurrency}`);
    
    if (response.data && response.data.rates && response.data.rates[toCurrency]) {
      const rate = response.data.rates[toCurrency];
      const convertedAmount = amount * rate;
      return Math.round(convertedAmount * 100) / 100;
    } else {
      throw new Error(`Currency ${toCurrency} not found in rates`);
    }
  } catch (error) {
    console.error('Real currency API failed, using fallback:', error.message);
    // Fallback to mock conversion
    return await fallbackConvertCurrency(amount, fromCurrency, toCurrency);
  }
};

// Fallback conversion rates
async function fallbackConvertCurrency(amount, fromCurrency, toCurrency) {
  const conversionRates = {
    USD: 1,
    EUR: 0.92,
    GBP: 0.79,
    INR: 83.12,
    CAD: 1.36,
    AUD: 1.52,
    JPY: 147.89
  };

  const amountInUSD = amount / (conversionRates[fromCurrency] || 1);
  const convertedAmount = amountInUSD * (conversionRates[toCurrency] || 1);
  return Math.round(convertedAmount * 100) / 100;
}

// Get countries and currencies (from PDF requirement)
exports.getCountriesCurrencies = async () => {
  try {
    const response = await axios.get('https://restcountries.com/v3.1/all?fields=name,currencies');
    return response.data;
  } catch (error) {
    console.error('Countries API failed:', error.message);
    return [];
  }
};