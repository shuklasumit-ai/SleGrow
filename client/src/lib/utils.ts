import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | null | undefined, currency?: string) {
  if (!amount && amount !== 0) return "-";
  
  // Currency sanctity rule: Use actual currency symbol if available, otherwise show plain number
  if (!currency) {
    // No currency symbol if currency info unavailable - per currency sanctity rule
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  }
  
  // Use actual currency symbol when currency is provided
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Enhanced currency formatter for leads with account-based currency lookup
export function formatLeadCurrency(amount: number | null | undefined, accountCurrency?: string) {
  if (!amount && amount !== 0) return "-";
  
  // Currency sanctity rule: Use account's currency if available, otherwise show plain number
  if (accountCurrency) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: accountCurrency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  }
  
  // No hardcoded $ symbols - show plain number if no currency available
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}
