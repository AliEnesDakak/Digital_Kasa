/**
 * Stock Matcher Utility
 * Provides Turkish-aware text normalization and resilient multi-level matching
 * between POS menu products and user-defined inventory stock items.
 */

/**
 * Normalizes text for resilient matching:
 * - Turkish case conversion (İ -> i, I/ı -> i, Ş -> s, etc.)
 * - Strips parentheses, brackets, dots, dashes, slashes, punctuation
 * - Collapses whitespace
 * Example: "SU (0.5L)" -> "su 0 5l", "Su 0.5L" -> "su 0 5l"
 */
export function normalizeText(str) {
  if (!str && str !== 0) return '';
  return str
    .toString()
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'c')
    .toLowerCase()
    .replace(/[\(\)\[\]\{\}\.,\/#!$%\^&\*;:{}=\-_`~?+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Determines if a stock item corresponds to a given menu product or sold order item.
 *
 * @param {Object} stockItem - Stock item from useStockStore ({ id, name, productId, productName, ... })
 * @param {Object} productOrSold - Menu product or cart item ({ id, name, ... })
 * @returns {boolean}
 */
export function isStockMatch(stockItem, productOrSold) {
  if (!stockItem || !productOrSold) return false;

  const targetId = (productOrSold.id || '').toString().trim();
  const targetName = (productOrSold.name || '').toString().trim();

  // 1. Direct explicit ID link
  if (stockItem.productId && targetId && stockItem.productId === targetId) {
    return true;
  }
  if (stockItem.id && targetId && stockItem.id === targetId) {
    return true;
  }

  // 2. Direct exact raw lowercase match
  const rawStockName = (stockItem.name || '').trim().toLowerCase();
  const rawTargetName = targetName.toLowerCase();
  const rawProductName = (stockItem.productName || '').trim().toLowerCase();
  const rawTargetId = targetId.toLowerCase();

  if (rawStockName && rawTargetName && rawStockName === rawTargetName) return true;
  if (rawProductName && rawTargetName && rawProductName === rawTargetName) return true;
  if (rawStockName && rawTargetId && rawStockName === rawTargetId) return true;
  if (rawProductName && rawTargetId && rawProductName === rawTargetId) return true;

  // 3. Normalized exact name match (removes Turkish diacritics & punctuation)
  const normStockName = normalizeText(stockItem.name);
  const normProductName = normalizeText(stockItem.productName);
  const normTargetName = normalizeText(targetName);
  const normTargetId = normalizeText(targetId);

  if (normStockName && normTargetName && normStockName === normTargetName) return true;
  if (normProductName && normTargetName && normProductName === normTargetName) return true;
  if (normStockName && normTargetId && normStockName === normTargetId) return true;
  if (normProductName && normTargetId && normProductName === normTargetId) return true;

  // 4. Token & prefix matching for variations like "Su 0.5L" vs "SU (0.5L)" or "Su"
  if (normStockName && normTargetName) {
    if (normStockName.length >= 2 && normTargetName.length >= 2) {
      if (
        normStockName.startsWith(normTargetName + ' ') ||
        normTargetName.startsWith(normStockName + ' ')
      ) {
        return true;
      }
    }
  }

  if (normProductName && normTargetName) {
    if (normProductName.length >= 2 && normTargetName.length >= 2) {
      if (
        normProductName.startsWith(normTargetName + ' ') ||
        normTargetName.startsWith(normProductName + ' ')
      ) {
        return true;
      }
      if (normTargetName.includes(normProductName) || normProductName.includes(normTargetName)) {
        // If one contains the other and length >= 3 (e.g. "Kola" in "Kola Kutu")
        if (normProductName.length >= 3 && normTargetName.length >= 3) {
          return true;
        }
      }
    }
  }

  return false;
}
