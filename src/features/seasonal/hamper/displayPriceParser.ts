export const DISPLAY_PRICE_PARSER_VERSION = 7;

export type DisplayPrice = {
  raw: string;
  effectiveUnitPrice: number | null;
  regularUnitPrice: number | null;
  discountPercentage: number | null;
  promotionNote: string | null;
  programTags: string[];
  presentation: 'single' | 'discount' | 'special' | 'unresolved';
  status: 'resolved' | 'unresolved';
  parserVersion: number;
};

export function normalizeDisplaySearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
}

function parseVietnameseAmount(value: string): number | null {
  const text = value.trim().replace(/\s/g, '').replace(/[₫đ]/gi, '');
  if (!text) return null;
  const compact = text.match(/^(\d+(?:[.,]\d{1,2})?)k$/i);
  if (compact) {
    const amount = Math.round(Number(compact[1].replace(',', '.')) * 1000);
    return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
  }
  if (!/^\d{1,3}(?:[.,]\d{3})+$|^\d+$/.test(text)) return null;
  const parsed = Number(text.replace(/[.,]/g, ''));
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function parseStandaloneAmount(value: string): number | null {
  const text = value.trim();
  if (!/^(?:\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?k?)(?:\s*(?:đ|₫|vnd))?$/i.test(text)) return null;
  return parseVietnameseAmount(text);
}

function labeledValue(line: string, labels: string): string | null {
  const match = line.match(new RegExp('^\\s*(?:' + labels + ')\\s*[:\\-]?\\s*(.+)$', 'i'));
  return match?.[1]?.trim() ?? null;
}

function amountFromLabeledLine(line: string, labels: string): number | null {
  const value = labeledValue(line, labels);
  return value ? parseStandaloneAmount(value) : null;
}

function isSpecialOffer(text: string): boolean {
  return /(mua\s*\d|tặng|combo|com(?:bo)?\s*lô|lô\s*\d|bundle|mua\s*kèm|đồng\s*giá|áp\s*dụng\s*(?:khi|cho)|điều\s*kiện|khi\s*mua|thành\s*viên|member|từ\s*\d|trở\s*lên)/i.test(text);
}

function stripProgramLabel(line: string): string {
  return line.replace(/^\s*(?:spot|the\s*1|the1|ctkm|khuyến mãi)\s*[:\-]?\s*/i, '').trim();
}

const REGULAR_LABELS = 'thường|giá\\s*thường|regular';
const PROGRAM_LABELS = 'spot|the\\s*1|the1|ctkm|khuyến\\s*mãi';


function extractProgramTags(lines: string[]): string[] {
  const tags = new Set<string>();
  for (const line of lines) {
    const match = line.match(/^\s*(spot|the\s*1|the1|ctkm|khuyến\s*mãi|clear)\s*[:\-]?/i);
    if (!match) continue;
    const token = match[1].replace(/\s+/g, '').toLocaleUpperCase('vi');
    tags.add(token === 'KHUYẾNMÃI' ? 'KHUYẾN MÃI' : token);
  }
  return [...tags];
}

export function parseDisplayPrice(rawValue: string, regularPriceRaw = ''): DisplayPrice {
  const raw = String(rawValue ?? '');
  const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const programTags = extractProgramTags(lines);
  const regularLine = lines.find((line) => labeledValue(line, REGULAR_LABELS) !== null);
  const clearLine = lines.find((line) => labeledValue(line, 'clear') !== null);
  const programLines = lines.filter((line) => labeledValue(line, PROGRAM_LABELS) !== null);
  const specialLines = lines.filter(isSpecialOffer);
  const explicitRegularPrice = regularLine ? amountFromLabeledLine(regularLine, REGULAR_LABELS) : null;
  const sourceRegularPrice = parseStandaloneAmount(regularPriceRaw);
  const regularFallback = explicitRegularPrice ?? sourceRegularPrice;

  let effectiveUnitPrice: number | null = null;
  let regularUnitPrice: number | null = explicitRegularPrice;
  let discountPercentage: number | null = null;
  let promotionNote: string | null = null;
  let presentation: DisplayPrice['presentation'] = 'unresolved';

  if (specialLines.length > 0) {
    effectiveUnitPrice = regularFallback;
    regularUnitPrice = regularFallback;
    promotionNote = specialLines.map(stripProgramLabel).join(' · ');
    presentation = 'special';
  } else if (programLines.length > 0) {
    const programPrices = programLines.map((line) => amountFromLabeledLine(line, PROGRAM_LABELS));
    const distinctPrices = [...new Set(programPrices.filter((price): price is number => price !== null))];
    if (programPrices.every((price) => price !== null) && distinctPrices.length === 1) {
      effectiveUnitPrice = distinctPrices[0];
      const comparisonRegularPrice = explicitRegularPrice ?? sourceRegularPrice;
      if (comparisonRegularPrice !== null && effectiveUnitPrice < comparisonRegularPrice) {
        regularUnitPrice = comparisonRegularPrice;
        discountPercentage = Math.round(((comparisonRegularPrice - effectiveUnitPrice) / comparisonRegularPrice) * 100);
        presentation = discountPercentage > 0 ? 'discount' : 'single';
      } else {
        regularUnitPrice = null;
        presentation = 'single';
      }
    } else {
      effectiveUnitPrice = regularFallback;
      regularUnitPrice = regularFallback;
      promotionNote = programLines.join(' · ');
      presentation = 'special';
    }
  } else if (clearLine) {
    effectiveUnitPrice = amountFromLabeledLine(clearLine, 'clear');
    presentation = effectiveUnitPrice === null ? 'unresolved' : 'single';
  } else if (regularLine) {
    effectiveUnitPrice = explicitRegularPrice;
    regularUnitPrice = explicitRegularPrice;
    presentation = effectiveUnitPrice === null ? 'unresolved' : 'single';
  } else if (lines.length === 1) {
    effectiveUnitPrice = parseStandaloneAmount(lines[0]);
    if (effectiveUnitPrice !== null) presentation = 'single';
  }

  // GIÁ BÁN is a safe fallback only when GIÁ BÁN HIỂN THỊ does not provide
  // a usable ordinary price. It must not create a false comparison for one
  // SPOT/THE 1/CTKM price line.
  if (effectiveUnitPrice === null && programLines.length === 0 && specialLines.length === 0
    && sourceRegularPrice !== null) {
    effectiveUnitPrice = sourceRegularPrice;
    regularUnitPrice = sourceRegularPrice;
    presentation = 'single';
  }

  if (effectiveUnitPrice === null) {
    presentation = 'unresolved';
    discountPercentage = null;
  }

  return {
    raw,
    effectiveUnitPrice,
    regularUnitPrice,
    discountPercentage,
    promotionNote,
    programTags,
    presentation,
    status: effectiveUnitPrice === null ? 'unresolved' : 'resolved',
    parserVersion: DISPLAY_PRICE_PARSER_VERSION,
  };
}
