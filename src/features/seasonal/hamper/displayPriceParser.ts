export const DISPLAY_PRICE_PARSER_VERSION = 4;

export type DisplayPrice = {
  raw: string;
  effectiveUnitPrice: number | null;
  regularUnitPrice: number | null;
  promotionNote: string | null;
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
  if (compact) return Math.round(Number(compact[1].replace(',', '.')) * 1000);
  if (!/^\d{1,3}(?:[.,]\d{3})+$|^\d+$/.test(text)) return null;
  const parsed = Number(text.replace(/[.,]/g, ''));
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function amountFromLine(line: string): number | null {
  const match = line.match(/(?:^|[:\s])(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?k?)(?:\s*(?:đ|₫|vnd))?(?:$|\s)/i);
  return match ? parseVietnameseAmount(match[1]) : null;
}

function isSpecialOffer(text: string): boolean {
  return /(mua\s*\d|tặng|combo|com(?:bo)?\s*lô|lô\s*\d|bundle|mua\s*kèm|đồng\s*giá|áp\s*dụng\s*(?:khi|cho)|điều\s*kiện|khi\s*mua|thành\s*viên|member|từ\s*\d|trở\s*lên)/i.test(text);
}

export function parseDisplayPrice(rawValue: string, regularPriceRaw = ''): DisplayPrice {
  const raw = String(rawValue ?? '');
  const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const regularLine = lines.find((line) => /^\s*(thường|giá thường|regular)\s*:/i.test(line));
  const clearLine = lines.find((line) => /^\s*clear\s*:/i.test(line));
  const programLines = lines.filter((line) => /^\s*(spot|the\s*1|the1|ctkm|khuyến mãi)\s*:/i.test(line));
  const regularLinePrice = regularLine ? amountFromLine(regularLine) : null;
  const sourceRegularPrice = amountFromLine(regularPriceRaw);
  const regularUnitPrice = regularLinePrice ?? sourceRegularPrice;
  const specialLine = lines.find((line) => isSpecialOffer(line));
  let effectiveUnitPrice: number | null = null;
  let promotionNote: string | null = null;

  if (specialLine) {
    effectiveUnitPrice = regularUnitPrice;
    promotionNote = specialLine.replace(/^\s*(spot|the\s*1|the1|ctkm|khuyến mãi)\s*:\s*/i, '').trim() || specialLine;
  } else if (programLines.length > 0) {
    const programPrices = programLines.map(amountFromLine);
    const distinctPrices = [...new Set(programPrices.filter((price): price is number => price !== null))];
    if (programLines.length === 1 && programPrices[0] !== null) {
      effectiveUnitPrice = programPrices[0];
    } else if (programPrices.every((price) => price !== null) && distinctPrices.length === 1) {
      effectiveUnitPrice = distinctPrices[0];
    } else {
      effectiveUnitPrice = regularUnitPrice;
      promotionNote = programLines.join(' · ');
    }
  } else if (clearLine) {
    effectiveUnitPrice = amountFromLine(clearLine);
  } else if (regularUnitPrice !== null) {
    effectiveUnitPrice = regularUnitPrice;
  } else if (lines.length === 1 && !isSpecialOffer(lines[0])) {
    effectiveUnitPrice = amountFromLine(lines[0]);
  }

  return {
    raw,
    effectiveUnitPrice,
    regularUnitPrice,
    promotionNote,
    status: effectiveUnitPrice === null ? 'unresolved' : 'resolved',
    parserVersion: DISPLAY_PRICE_PARSER_VERSION,
  };
}
