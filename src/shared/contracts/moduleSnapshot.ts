/** Snapshot dataset identity. Deliberately distinct from Home RetailModuleId workflow identity. */
export type SnapshotModuleId =
  | 'inventory' | 'price' | 'orders' | 'sales' | 'products' | 'delivery' | 'product-dates' | 'stocktake';

export type SnapshotDatasetId = 'ton-gia' | 'thay-doi-gia' | 'thung-lo' | 'date' | 'in-gia';

/**
 * Shared source dataset record. moduleId is the existing IndexedDB key path;
 * the dataset: prefix keeps these records separate from authorized module snapshots.
 */
export type CachedSnapshotDataset = {
  moduleId: `dataset:${SnapshotDatasetId}`;
  datasetId: SnapshotDatasetId;
  releaseId: string;
  snapshotDate: string;
  cachedAt: string;
  data: unknown[][];
};

/** Read-only snapshot shape consumed by features; Data owns fetching, parsing and persistence. */
export type CachedModuleSnapshot = {
  moduleId: SnapshotModuleId;
  version: string;
  snapshotDate: string;
  cachedAt: string;
  data: unknown;
};
