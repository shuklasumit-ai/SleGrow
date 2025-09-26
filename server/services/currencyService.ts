import { db } from '../db';
import { currencies } from '../../shared/schema';
import { eq } from 'drizzle-orm';

/**
 * Centralized Currency Service for consistent currency handling across the application
 */
export class CurrencyService {
  private static exchangeRates: Record<string, Record<string, number>> = {};
  private static lastUpdated: Date | null = null;

  /**
   * Convert amount between currencies using direct calculation (server-side)
   */
  static async convertCurrency(
    amount: number,
    fromCurrency: string,
    toCurrency: string
  ): Promise<number> {
    if (fromCurrency === toCurrency) return amount;

    // Simple exchange rates for demo (in production, use real-time rates)
    const exchangeRates: Record<string, Record<string, number>> = {
      'INR': {
        'USD': 0.01203079884504331, // 1 INR = 0.012 USD (based on actual conversion)
        'EUR': 0.011,
      },
      'USD': {
        'INR': 83.13, // 1 USD = 83.13 INR  
        'EUR': 0.92,
      },
      'EUR': {
        'USD': 1.09,
        'INR': 90.65,
      }
    };

    try {
      const rate = exchangeRates[fromCurrency]?.[toCurrency];
      if (rate) {
        return amount * rate;
      } else {
        console.error(`No exchange rate found for ${fromCurrency} to ${toCurrency}`);
        return amount; // Fallback to original amount
      }
    } catch (error) {
      console.error('Currency conversion error:', error);
      return amount; // Fallback to original amount
    }
  }

  /**
   * Get currency symbol by currency code
   */
  static async getCurrencySymbol(currencyCode: string): Promise<string> {
    try {
      const currency = await db
        .select({ symbol: currencies.symbol })
        .from(currencies)
        .where(eq(currencies.code, currencyCode))
        .limit(1);

      return currency.length > 0 ? currency[0].symbol : currencyCode;
    } catch (error) {
      console.error('Error getting currency symbol:', error);
      return currencyCode;
    }
  }

  /**
   * Format currency value with symbol
   */
  static formatCurrency(amount: number, currencyCode: string, symbol?: string): string {
    if (symbol) {
      return `${symbol}${amount.toLocaleString()}`;
    }
    return amount.toLocaleString();
  }

  /**
   * Convert multiple values to target currency
   */
  static async convertMultipleValues(
    values: Array<{ amount: number; fromCurrency: string; id: any }>,
    toCurrency: string
  ): Promise<Record<any, number>> {
    const conversions: Record<any, number> = {};

    for (const item of values) {
      if (item.amount && item.amount > 0) {
        const convertedAmount = await this.convertCurrency(
          item.amount,
          item.fromCurrency || 'USD',
          toCurrency
        );
        conversions[item.id] = convertedAmount;
      }
    }

    return conversions;
  }
}