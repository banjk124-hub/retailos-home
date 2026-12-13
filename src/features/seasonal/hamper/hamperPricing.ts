const VND_FORMATTER = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

export function formatHamperMoney(value: number): string {
  return VND_FORMATTER.format(value);
}

export function formatHamperSnapshotDate(value: string): string {
  if (!value.trim()) return 'chưa rõ ngày';
  const normalized = /^\d{8}$/.test(value)
    ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`
    : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

export type ParsedPrice = {
  valid: boolean;
  appliedPrice: number | null;
  regularPrice: number | null;
  promotionLabel: string | null;
  savingAmount: number;
  savingPercent: number;
  error?: string;
};

export type HamperCatalogIdentityMode = 'goldcode' | 'goldcode-barcode';

export type HamperProduct = {
  source: string;
  goldcode: string;
  name: string;
  barcode: string;
  stock: number | null;
  imageUrl: string | null;
  displayPriceRaw: string;
  searchText: string;
  price: ParsedPrice;
  /** Unique only within the active catalog snapshot; not a permanent product ID. */
  catalogRowId?: string;
  /** Identity rule observed when this row was parsed. */
  catalogIdentityMode?: HamperCatalogIdentityMode;
  /** True when even GOLDCODE + BARCODE cannot uniquely distinguish this source row. */
  catalogIdentityAmbiguous?: boolean;
  /** 1-based row number in the TỒN GIÁ sheet, including the header row. */
  sourceRowNumber?: number;
};

export type HamperDraftIdentity = {
  goldcode: string;
  barcode?: string;
  catalogIdentityMode?: HamperCatalogIdentityMode | 'legacy-barcode';
  savedItem?: { barcode: string };
};

/** Build a unique UI row key for both current and legacy cached catalog records. */
export function getHamperCatalogRowId(product: HamperProduct, catalog: readonly HamperProduct[]): string {
  if (product.catalogRowId) return product.catalogRowId;
  const group = catalog.filter((item) => item.goldcode === product.goldcode);
  if (group.length === 1) return `gold:${encodeURIComponent(product.goldcode)}`;
  const sameBarcode = group.filter((item) => item.barcode === product.barcode);
  if (product.barcode && sameBarcode.length === 1) {
    return `gold-bar:${encodeURIComponent(product.goldcode)}:${encodeURIComponent(product.barcode)}`;
  }
  return `ambiguous:${encodeURIComponent(product.goldcode)}:${catalog.indexOf(product)}`;
}

export function getHamperDraftLineId(draft: HamperDraftIdentity & { lineId?: string; catalogRowId?: string }): string {
  if (draft.lineId) return draft.lineId;
  if (draft.catalogRowId) return draft.catalogRowId;
  const barcode = draft.barcode ?? draft.savedItem?.barcode;
  return barcode ? `legacy-bar:${draft.goldcode}:${barcode}` : `legacy-gold:${draft.goldcode}`;
}

/**
 * Resolve a selected draft row against the latest catalog.
 * Current multiplicity is authoritative: a sole current GOLDCODE row is unambiguous
 * even when its BARCODE changed; multiple current rows require an exact unique BARCODE.
 */
export function resolveHamperDraftProduct<T extends HamperDraftIdentity>(
  draft: T,
  catalog: readonly HamperProduct[],
): HamperProduct | null {
  const group = catalog.filter((product) => product.goldcode === draft.goldcode);
  if (group.length === 0) return null;
  if (group.length === 1) return group[0];

  const barcode = draft.barcode ?? draft.savedItem?.barcode;
  if (!barcode) return null;

  const matches = group.filter((product) => product.barcode === barcode);
  if (matches.length !== 1 || matches[0].catalogIdentityAmbiguous) return null;
  return matches[0];
}

export type HamperPriceBaseline = {
  appliedPrice: number;
  regularPrice: number | null;
  promotionLabel: string | null;
  displayPriceRaw: string;
  releaseId: string;
  snapshotDate: string;
};

export function captureHamperPriceBaseline(
  product: HamperProduct,
  releaseId: string,
  snapshotDate: string,
): HamperPriceBaseline {
  if (!product.price.valid || product.price.appliedPrice === null) {
    throw new Error('Không thể ghi nhận giá ban đầu của sản phẩm chưa xác định được giá.');
  }
  return {
    appliedPrice: product.price.appliedPrice,
    regularPrice: product.price.regularPrice,
    promotionLabel: product.price.promotionLabel,
    displayPriceRaw: product.displayPriceRaw,
    releaseId,
    snapshotDate,
  };
}

export function hasHamperPriceChanged(
  baseline: HamperPriceBaseline,
  product: HamperProduct,
): boolean {
  if (!product.price.valid || product.price.appliedPrice === null) return false;
  return baseline.appliedPrice !== product.price.appliedPrice
    || baseline.regularPrice !== product.price.regularPrice
    || baseline.promotionLabel !== product.price.promotionLabel;
}

const EXPECTED_HEADERS = [
  'NGUỒN',
  'GOLDCODE',
  'TÊN SẢN PHẨM',
  'BARCODE',
  'TỒN',
  'GIÁ BÁN',
  'NGÀY CẬP NHẬT',
  'THÔNG TIN',
  'ẢNH BARCODE',
  'BANNER',
  'GIÁ BÁN HIỂN THỊ',
] as const;

function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function parseGroupedInteger(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) ? value : null;
  }
  const text = toText(value);
  if (!text || !/^-?(?:\d+|\d{1,3}(?:[.,]\d{3})+)$/.test(text)) return null;
  const parsed = Number(text.replace(/[.,]/g, ''));
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function parseStock(value: unknown): number | null {
  return parseGroupedInteger(value);
}

function parseMoney(value: string): number | null {
  if (!/^(?:\d+|\d{1,3}(?:[.,]\d{3})+)$/.test(value)) return null;
  const parsed = Number(value.replace(/[.,]/g, ''));
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function parseDisplayedPrice(rawValue: unknown): ParsedPrice {
  const raw = toText(rawValue);
  if (!raw) {
    return { valid: false, appliedPrice: null, regularPrice: null, promotionLabel: null, savingAmount: 0, savingPercent: 0, error: 'Thiếu giá bán hiển thị.' };
  }

  const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const entries: Array<{ label: string; amount: number }> = [];
  for (const line of lines) {
    const match = line.match(/^([^:]+):\s*([\d.,]+)\s*(?:đ|vnd)?$/i);
    if (!match) {
      return { valid: false, appliedPrice: null, regularPrice: null, promotionLabel: null, savingAmount: 0, savingPercent: 0, error: 'Định dạng giá hiển thị chưa xác định.' };
    }
    const label = match[1].trim();
    const amount = parseMoney(match[2]);
    if (!label || amount === null) {
      return { valid: false, appliedPrice: null, regularPrice: null, promotionLabel: null, savingAmount: 0, savingPercent: 0, error: 'Không thể phân tích số tiền trong giá hiển thị.' };
    }
    entries.push({ label, amount });
  }

  if (entries.length === 1) {
    return {
      valid: true,
      appliedPrice: entries[0].amount,
      regularPrice: null,
      promotionLabel: entries[0].label,
      savingAmount: 0,
      savingPercent: 0,
    };
  }

  if (entries.length !== 2) {
    return { valid: false, appliedPrice: null, regularPrice: null, promotionLabel: null, savingAmount: 0, savingPercent: 0, error: 'Có nhiều mức giá nhưng không đủ căn cứ xác định giá áp dụng.' };
  }

  const ordinary = entries.filter((entry) => entry.label.toLocaleUpperCase('vi-VN') === 'THƯỜNG');
  const promotional = entries.filter((entry) => entry.label.toLocaleUpperCase('vi-VN') !== 'THƯỜNG');
  if (ordinary.length !== 1 || promotional.length !== 1 || promotional[0].amount >= ordinary[0].amount) {
    return { valid: false, appliedPrice: null, regularPrice: null, promotionLabel: null, savingAmount: 0, savingPercent: 0, error: 'Không xác định được cặp giá khuyến mãi và giá thường hợp lệ.' };
  }

  const savingAmount = ordinary[0].amount - promotional[0].amount;
  return {
    valid: true,
    appliedPrice: promotional[0].amount,
    regularPrice: ordinary[0].amount,
    promotionLabel: promotional[0].label,
    savingAmount,
    savingPercent: Math.round((savingAmount / ordinary[0].amount) * 1000) / 10,
  };
}

/** Parse every non-empty source row independently; GOLDCODE multiplicity is classified after parsing. */
export function parseTonGiaDataset(data: unknown): HamperProduct[] {
  if (!Array.isArray(data) || data.length < 1 || !Array.isArray(data[0])) {
    throw new Error('Dataset TỒN GIÁ không có cấu trúc bảng hợp lệ.');
  }
  const header = data[0].map(toText);
  if (header.length !== EXPECTED_HEADERS.length || EXPECTED_HEADERS.some((value, index) => header[index] !== value)) {
    throw new Error('Cấu trúc cột TỒN GIÁ không khớp hợp đồng dữ liệu.');
  }

  const rows: Array<HamperProduct & { sourceRowNumber: number }> = [];
  data.slice(1).forEach((rawRow, index) => {
    if (!Array.isArray(rawRow) || rawRow.length !== EXPECTED_HEADERS.length) {
      throw new Error('Dòng dữ liệu TỒN GIÁ thứ ' + (index + 2) + ' không đủ 11 cột.');
    }
    const row = rawRow as unknown[];
    if (row.every((value) => toText(value) === '')) return;
    const imageUrl = toText(row[8]);
    const goldcode = toText(row[1]);
    const name = toText(row[2]);
    const barcode = toText(row[3]);
    if (!goldcode || !name) {
      throw new Error('Dòng dữ liệu TỒN GIÁ thứ ' + (index + 2) + ' thiếu GOLDCODE hoặc TÊN SẢN PHẨM.');
    }
    rows.push({
      source: toText(row[0]),
      goldcode,
      name,
      barcode,
      stock: parseStock(row[4]),
      imageUrl: /^https?:\/\//i.test(imageUrl) ? imageUrl : null,
      displayPriceRaw: toText(row[10]),
      searchText: normalizeSearch([name, goldcode, barcode].join(' ')),
      price: parseDisplayedPrice(row[10]),
      sourceRowNumber: index + 2,
    });
  });

  const goldcodeCounts = new Map<string, number>();
  const pairCounts = new Map<string, number>();
  for (const row of rows) {
    goldcodeCounts.set(row.goldcode, (goldcodeCounts.get(row.goldcode) ?? 0) + 1);
    const pairKey = JSON.stringify([row.goldcode, row.barcode]);
    pairCounts.set(pairKey, (pairCounts.get(pairKey) ?? 0) + 1);
  }

  return rows.map((row) => {
    const groupCount = goldcodeCounts.get(row.goldcode) ?? 0;
    const pairKey = JSON.stringify([row.goldcode, row.barcode]);
    const pairCount = pairCounts.get(pairKey) ?? 0;
    const catalogIdentityMode = groupCount === 1 ? 'goldcode' : 'goldcode-barcode';
    const catalogIdentityAmbiguous = groupCount > 1 && (!row.barcode || pairCount > 1);
    const catalogRowId = groupCount === 1
      ? `gold:${encodeURIComponent(row.goldcode)}`
      : catalogIdentityAmbiguous
        ? `ambiguous:${encodeURIComponent(row.goldcode)}:${row.sourceRowNumber}`
        : `gold-bar:${encodeURIComponent(row.goldcode)}:${encodeURIComponent(row.barcode)}`;
    return {
      ...row,
      catalogRowId,
      catalogIdentityMode,
      catalogIdentityAmbiguous,
    };
  });
}

function normalizeSearch(value: string): string {
  return value.toLocaleLowerCase('vi-VN').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
}

export function searchHamperProducts(products: readonly HamperProduct[], query: string, limit = 30): HamperProduct[] {
  const term = normalizeSearch(query);
  if (!term) return [];
  const exact = products.filter((product) => product.barcode === query.trim() || product.goldcode === query.trim());
  if (exact.length) return exact.slice(0, limit);
  return products
    .filter((product) => product.searchText.includes(term))
    .slice(0, limit);
}
