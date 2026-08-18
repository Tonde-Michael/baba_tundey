/**
 * Currency formatting utility for Ghana Cedis (GH₵)
 */
export const formatCurrency = (amount: number): string => {
  return `GH₵${amount.toLocaleString('en-GH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Format currency without symbol for input fields
 */
export const formatAmount = (amount: number): string => {
  return amount.toLocaleString('en-GH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/**
 * Parse currency string to number
 */
export const parseCurrency = (currencyString: string): number => {
  return parseFloat(currencyString.replace(/[^0-9.-]+/g, '')) || 0;
};