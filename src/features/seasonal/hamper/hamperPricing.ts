import { parseSeasonalCatalogRows, type SeasonalProductRow } from '../data/seasonalCatalogCache';
export { parseSeasonalStock as parseStock } from '../data/seasonalCatalogCache';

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

/** Project shared Seasonal rows into the Hamper-owned pricing/search contract. */
export function toHamperProducts(rows: readonly SeasonalProductRow[]): HamperProduct[] {
  return rows.map((row) => ({
    source: row.source,
    goldcode: row.goldcode,
    name: row.name,
    barcode: row.barcode,
    stock: row.stock,
    imageUrl: row.imageUrl,
    displayPriceRaw: row.displayPriceRaw,
    searchText: normalizeSearch([row.name, row.goldcode, row.barcode].join(' ')),
    price: parseDisplayedPrice(row.displayPriceRaw),
    catalogRowId: row.rowId,
    catalogIdentityMode: row.identityMode,
    catalogIdentityAmbiguous: row.identityAmbiguous,
    sourceRowNumber: row.sourceRowNumber,
  }));
}

/** Compatibility parser retained for fixtures; production sync consumes Seasonal cache rows. */
export function parseTonGiaDataset(data: unknown): HamperProduct[] {
  return toHamperProducts(parseSeasonalCatalogRows(data));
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
