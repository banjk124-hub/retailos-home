import { normalizeDisplaySearch } from './displayPriceParser';

export type DisplaySearchCandidate = {
  name: string;
  barcode: string;
  goldcode: string;
  information: string;
  source: string;
  regularPriceRaw: string;
  displayPrice: { raw: string };
};

function editDistanceWithin(left: string, right: string, maximum: number): number | null {
  if (Math.abs(left.length - right.length) > maximum || right.length > 32) return null;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    let rowMinimum = row;
    for (let column = 1; column <= right.length; column += 1) {
      const cost = left[row - 1] === right[column - 1] ? 0 : 1;
      const value = Math.min(current[column - 1] + 1, previous[column] + 1, previous[column - 1] + cost);
      current[column] = value;
      rowMinimum = Math.min(rowMinimum, value);
    }
    if (rowMinimum > maximum) return null;
    previous = current;
  }
  return previous[right.length] <= maximum ? previous[right.length] : null;
}

function tokenMatchScore(token: string, fieldValue: string, weight: number, allowFuzzy: boolean): number {
  if (!fieldValue) return 0;
  const words = fieldValue.split(/\s+/).filter(Boolean);
  if (fieldValue === token || words.includes(token)) return weight * 6;
  if (fieldValue.startsWith(token) || words.some((word) => word.startsWith(token))) return weight * 4;
  if (fieldValue.includes(token) || words.some((word) => word.includes(token))) return weight * 2;
  if (!allowFuzzy || token.length < 5) return 0;
  const maximum = token.length >= 8 ? 2 : 1;
  const distance = words.reduce<number | null>((best, word) => {
    const candidate = editDistanceWithin(token, word, maximum);
    return candidate !== null && (best === null || candidate < best) ? candidate : best;
  }, null);
  return distance === null ? 0 : weight * (distance === 1 ? 1.5 : 0.8);
}

function rankCandidates<T extends DisplaySearchCandidate>(
  products: readonly T[],
  tokens: readonly string[],
  allowFuzzyName: boolean,
  normalizedQuery: string,
): Array<{ product: T; score: number }> {
  return products.map((product) => {
    const name = normalizeDisplaySearch(product.name);
    const fields = [
      { value: normalizeDisplaySearch(product.barcode), weight: 24, fuzzy: false },
      { value: normalizeDisplaySearch(product.goldcode), weight: 22, fuzzy: false },
      { value: name, weight: 14, fuzzy: allowFuzzyName },
      { value: normalizeDisplaySearch(product.information), weight: 5, fuzzy: false },
      { value: normalizeDisplaySearch(product.source), weight: 3, fuzzy: false },
      { value: normalizeDisplaySearch(product.regularPriceRaw + ' ' + product.displayPrice.raw), weight: 1, fuzzy: false },
    ];
    const exactIdentifier = fields.slice(0, 2).some((field) => field.value === normalizedQuery);
    let score = 0;
    for (const token of tokens) {
      let best = 0;
      for (const field of fields) {
        best = Math.max(best, tokenMatchScore(token, field.value, field.weight, field.fuzzy));
      }
      if (best === 0) return { product, score: 0 };
      score += best;
    }
    if (exactIdentifier) score += 10000;
    if (name === normalizedQuery) score += 5000;
    const nameTokenCount = name.split(/\s+/).filter(Boolean).length;
    if (tokens.every((token) => tokenMatchScore(token, name, 14, false) > 0)) {
      score += Math.max(0, 120 - Math.max(0, nameTokenCount - tokens.length) * 12);
    }
    return { product, score };
  }).filter((item) => item.score > 0);
}

export function searchDisplayProducts<T extends DisplaySearchCandidate>(products: readonly T[], query: string, limit = 36): T[] {
  const normalized = normalizeDisplaySearch(query);
  if (!normalized) return [];
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const identifierQuery = /^(?=.*\\d)[a-z0-9]+$/.test(normalized.replace(/\\s/g, ''));
  const exactAndPartial = rankCandidates(products, tokens, false, normalized);
  // Fuzzy work is a fallback only: it runs only when no exact/prefix/substring candidate exists.
  // It is limited to product names; identifiers and long descriptive fields are never fuzzy-matched.
  const ranked = exactAndPartial.length > 0
    ? exactAndPartial
    : rankCandidates(products, tokens, !identifierQuery, normalized);
  return ranked.sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name, 'vi'))
    .slice(0, limit).map((item) => item.product);
}
