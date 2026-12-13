/** Snapshot dataset identity. Deliberately distinct from Home RetailModuleId workflow identity. */
export type SnapshotModuleId =
  | 'inventory' | 'price' | 'orders' | 'sales' | 'products' | 'delivery' | 'product-dates' | 'stocktake';

/** Dataset identity is open-ended; concrete IDs belong to a release/data contract, not the cache engine. */
export type SnapshotDatasetId = string;

/**
 * Shared source dataset record. moduleId is the existing IndexedDB key path;
 * the dataset: prefix keeps records separate from feature/module snapshots.
 * The cache stores opaque data and does not impose a feature-specific row schema.
 */
export type CachedSnapshotDataset = {
  moduleId: `dataset:${string}`;
  datasetId: SnapshotDatasetId;
  releaseId: string;
  snapshotDate: string;
  publishedAt?: string;
  cachedAt: string;
  /** Unique identity for this atomic local commit; absent only on legacy cache records. */
  commitId?: string;
  schemaVersion?: string;
  data: unknown;
};

/** Read-only snapshot shape consumed by features; Data owns fetching, parsing and persistence. */
export type CachedModuleSnapshot = {
  moduleId: SnapshotModuleId;
  version: string;
  snapshotDate: string;
  cachedAt: string;
  data: unknown;
};
