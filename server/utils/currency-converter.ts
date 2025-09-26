import { Storage } from '../storage/index.js';

interface ExchangeRates {
  [key: string]: number;
}

// Exchange rates (in production, these would come from a live API)
const exchangeRates: ExchangeRates = {
  'USD': 1.0,      // Base currency
  'EUR': 0.92,     // 1 USD = 0.92 EUR
  'AED': 3.67,     // 1 USD = 3.67 AED
  'INR': 83.12,    // 1 USD = 83.12 INR
  'GBP': 0.79,     // 1 USD = 0.79 GBP
};

export class CurrencyConverter {
  private storage: Storage;

  constructor(storage: Storage) {
    this.storage = storage;
  }

  /**
   * Convert amount from one currency to another
   * @param amount The amount to convert
   * @param fromCurrency Source currency code
   * @param toCurrency Target currency code
   * @returns Converted amount
   */
  async convertAmount(amount: number, fromCurrency: string, toCurrency: string): Promise<number> {
    if (fromCurrency === toCurrency) {
      return amount;
    }

    const fromRate = exchangeRates[fromCurrency];
    const toRate = exchangeRates[toCurrency];

    if (!fromRate || !toRate) {
      throw new Error(`Exchange rate not found for ${fromCurrency} to ${toCurrency}`);
    }

    // Convert to USD first, then to target currency
    const usdAmount = amount / fromRate;
    return usdAmount * toRate;
  }

  /**
   * Get currency symbol by currency code
   * @param currencyCode Currency code (USD, EUR, etc.)
   * @returns Currency symbol ($, €, etc.)
   */
  async getCurrencySymbol(currencyCode: string): Promise<string> {
    try {
      const currencies = await this.storage.getCurrencies();
      const currency = currencies.find(c => c.code === currencyCode);
      return currency?.symbol || currencyCode;
    } catch (error) {
      console.error('Error fetching currency symbol:', error);
      return currencyCode;
    }
  }

  /**
   * Get default system currency
   * @returns Default currency object
   */
  async getDefaultCurrency(): Promise<{ code: string; symbol: string } | null> {
    try {
      const defaultCurrency = await this.storage.getDefaultCurrency();
      return defaultCurrency ? {
        code: defaultCurrency.code,
        symbol: defaultCurrency.symbol
      } : null;
    } catch (error) {
      console.error('Error fetching default currency:', error);
      return null;
    }
  }

  /**
   * Format amount with currency symbol
   * @param amount The amount to format
   * @param currencyCode Currency code
   * @param showSymbol Whether to show currency symbol
   * @returns Formatted amount string
   */
  async formatAmount(amount: number, currencyCode: string, showSymbol: boolean = true): Promise<string> {
    if (!showSymbol) {
      return amount.toLocaleString();
    }

    const symbol = await this.getCurrencySymbol(currencyCode);
    return `${symbol}${amount.toLocaleString()}`;
  }

  /**
   * Get all active currencies for dropdown selection
   * @returns Array of currency objects
   */
  async getActiveCurrencies(): Promise<Array<{ code: string; symbol: string; name: string }>> {
    try {
      const currencies = await this.storage.getCurrencies();
      return currencies
        .filter(c => c.isActive)
        .map(c => ({
          code: c.code,
          symbol: c.symbol,
          name: c.name
        }));
    } catch (error) {
      console.error('Error fetching active currencies:', error);
      return [];
    }
  }
}