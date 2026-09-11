/**
 * Format a number as Turkish Lira currency.
 * e.g., 125 → "125.00 TL"
 */
export function formatTL(amount) {
  return `${amount.toFixed(2)} TL`;
}

/**
 * Format a number with thousands separator for display.
 * e.g., 2450 → "2,450.00 TL"
 */
export function formatTLFull(amount) {
  return `${amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL`;
}
