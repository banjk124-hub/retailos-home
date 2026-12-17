import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => fs.readFileSync(path, "utf8");
const contract = read("src/shared/contracts/moduleSnapshot.ts");
const cache = read("src/features/data/moduleDataService.ts");
const runtime = read("src/features/data/snapshotReleaseRuntime.ts");
const app = read("src/App.tsx");
const seasonal = read("src/features/seasonal/TetSeasonalPage.tsx");
const hamper = read("src/features/seasonal/hamper/HamperCatalogExperience.tsx");
const hamperDraftExperience = read("src/features/seasonal/hamper/useHamperCatalogDrafts.ts");
const hamperWorkspace = read("src/features/seasonal/hamper/useHamperWorkspace.ts");
const hamperCatalogSync = read("src/features/seasonal/hamper/hamperCatalogSync.ts");
const hamperSnapshotDiff = read("src/features/seasonal/hamper/hamperSnapshotDiff.ts");
const seasonalCache = read("src/features/seasonal/data/seasonalCatalogCache.ts");
const seasonalSync = read("src/features/seasonal/data/seasonalCatalogSync.ts");
const sharedDatasetConsumer = read("src/features/data/sharedDatasetConsumer.ts");
const hamperLibrary = read("src/features/seasonal/hamper/HamperLibraryView.tsx");
const hamperProducts = read("src/features/seasonal/hamper/HamperProductResults.tsx");
const hamperDetail = read("src/features/seasonal/hamper/HamperProductDetailSheet.tsx");
const hamperPanel = read("src/features/seasonal/hamper/HamperSelectedProductsPanel.tsx");
const hamperArchiveDialog = read("src/features/seasonal/hamper/HamperArchiveConfirmation.tsx");
const hamperLocalStore = read("src/features/seasonal/hamper/hamperLocalStore.ts");
const hamperRepository = read("src/features/seasonal/hamper/hamperRepository.ts");
const hamperSync = read("src/features/seasonal/hamper/hamperSync.ts");
const hamperDraftStore = read("src/features/seasonal/hamper/hamperDraftStore.ts");
const hamperCollectionSync = read("src/features/seasonal/hamper/hamperCollectionSync.ts");
const hamperCommitCoordinator = read("src/features/seasonal/hamper/hamperCommitCoordinator.ts");
const hamperCommitCoordinatorTest = read("tests/browser/hamper-commit-coordinator.spec.ts");
const hamperNestedMigration = read("supabase/migrations/20261215163200_tet_hamper_nested_collection_persistence.sql");
const hamperNestedCompatMigration = read("supabase/migrations/20261215163236_tet_hamper_nested_legacy_compatibility_and_invalidation.sql");
const hamperCustomerConstraintMigration = read("supabase/migrations/20261215163253_tet_hamper_customer_collection_constraint_hardening.sql");
const hamperMutationActorIndexMigration = read("supabase/migrations/20261215163323_tet_hamper_collection_mutation_actor_index.sql");
const hamperNestedReadMigration = read("supabase/migrations/20261215163415_tet_hamper_collection_read_legacy_projection_compatibility.sql");
const hamperLegacyNestedProjectionMigration = read("supabase/migrations/20261215164314_tet_hamper_legacy_rpc_nested_projection.sql");
const hamperArchiveTombstoneMigration = read("supabase/migrations/20261215164554_tet_hamper_archive_tombstone_and_index_cleanup.sql");
const hamperLegacyBroadcastMigration = read("supabase/migrations/20261215170119_tet_hamper_legacy_broadcast_invalidation_only.sql");
const hamperWorkingSessionAdapter = read("src/features/seasonal/hamper/hamperWorkingSession.ts");
const hamperRecoveryView = read("src/features/seasonal/hamper/HamperWorkingSessionRecoveryView.tsx");
const hamperLegacyProjectionMigration = read("supabase/migrations/20261215164314_tet_hamper_legacy_rpc_nested_projection.sql");
const hamperNestedSqlTest = read("supabase/tests/hamper_nested_collection_contract.sql");
const accountDirectorySecurityTest = read("supabase/tests/account_directory_revision_security_contract.sql");
const hamperLegacyBroadcastMigrationPath = "supabase/migrations/20261215170119_tet_hamper_legacy_broadcast_invalidation_only.sql";

const hamperCss = read("src/features/seasonal/hamper/hamper-vs01.css");
const motionSheet = read("src/shared/motion/MotionSheet.tsx");
const motionSheetPresence = read("src/shared/motion/useMotionSheetPresence.ts");
const motionCascade = read("src/shared/motion/MotionCascade.tsx");

const motionCss = read("src/shared/motion/motion.css");
const hamperExperience = read("docs/experience-design/features/hamper/FEATURE-EXPERIENCE.md");
const hamperRebuild = read("docs/seasonal/HAM_REBUILD_ARCHITECTURE.md");
// These four filenames intentionally match the already-applied Supabase DEV history versions.
// Never alter their timestamps or replay their SQL; verify `supabase migration list --remote` first.
const hamperBroadcast = read("supabase/migrations/20261212095053_tet_hamper_broadcast_summary.sql");
const hamperSnapshotSync = read("supabase/migrations/20261212121643_tet_hamper_full_snapshot_sync.sql");
const hamperDropRead = read("supabase/migrations/20261212121728_tet_hamper_remove_legacy_read_rpcs.sql");
const hamperArchiveMutation = read("supabase/migrations/20261212122222_tet_hamper_archive_mutation.sql");
const hamperArchiveSecurity = read("supabase/migrations/20261212123921_tet_hamper_archive_security_boundary.sql");
const hamperLedgerRls = read("supabase/migrations/20261212100916_tet_hamper_mutation_ledger_rls.sql");
const pricing = read("src/features/seasonal/hamper/hamperPricing.ts");
const hamperSchema = read("supabase/migrations/20261212060343_tet_hamper_shared_workflow.sql");
const hamperSecurity = read("supabase/migrations/20261212060412_tet_hamper_mutation_function_boundary.sql");
const hamperRevisionGuard = read("supabase/migrations/20261212061428_tet_hamper_revision_guard.sql");
const hamperMultiRowMigration = read("supabase/migrations/20261213100000_tet_hamper_allow_duplicate_goldcode_rows.sql");
const worker = read("workers/retailos-data/index.js");
const publisher = read("scripts/STEP_7_SNAPSHOT_PUBLISHER.gs");

for (const datasetId of ["ton-gia", "thay-doi-gia", "thung-lo", "date", "in-gia"]) {
  assert.ok(cache.includes("'" + datasetId + "'"), "Initial release adapter must include " + datasetId);
  if (datasetId === "date") assert.match(runtime, /\bdate:\s*\[/, "Release runtime must validate date");
  else assert.ok(runtime.includes('"' + datasetId + '"'), "Release runtime must validate " + datasetId);
  assert.ok(publisher.includes('"' + datasetId + '"'), "Publisher must publish " + datasetId);
}
assert.match(contract, /SnapshotDatasetId = string/);
assert.match(contract, /data: unknown/);
assert.match(cache, /DATABASE_VERSION = 1/);
assert.match(cache, /datasetCacheKey = \(datasetId: SnapshotDatasetId\): CachedSnapshotDataset\['moduleId'\] =>/);
assert.match(cache, /commitSharedSnapshotDatasets/);
assert.match(cache, /getCachedSnapshotDataset/);
assert.match(cache, /commitSnapshotDatasets/);
assert.match(cache, /SnapshotTransferStatus = 'pending' \| 'downloading' \| 'downloaded' \| 'verified' \| 'committed' \| 'failed' \| 'superseded'/);
assert.match(cache, /transferCacheKey = \(releaseId: string, datasetId: SnapshotDatasetId\)/);
assert.match(cache, /getSnapshotTransferRecords/);
assert.match(cache, /putSnapshotTransferRecord/);
assert.match(cache, /putSnapshotTransferRecords/);
assert.match(cache, /markSnapshotTransfersCommitted/);
assert.match(cache, /markSnapshotTransfersSuperseded/);
assert.match(cache, /isIncomingSnapshotOlder/,
  "An older release must be rejected against active cache metadata inside the write transaction.");
assert.match(cache, /DATABASE_VERSION = 1/, "DP-02 must preserve the existing IndexedDB schema version.");
assert.match(runtime, /getSnapshotTransferRecords\(release\.releaseId, SNAPSHOT_DATASET_IDS\)/);
assert.match(runtime, /Promise\.allSettled\(SNAPSHOT_DATASET_IDS\.map/, "Retry waits for all dataset requests to settle before another batch.");
assert.match(runtime, /status: "pending"/, "Transfer checkpoints must be initialized before dataset requests.");
assert.match(runtime, /putSnapshotTransferRecords\(pendingCheckpoints\)/, "Initial pending checkpoints must be batched into one IndexedDB transaction.");
assert.match(runtime, /status: "downloading"/);
assert.match(runtime, /status: "downloaded"/);
assert.match(runtime, /status: "verified"/);
assert.match(runtime, /checkpoint\.bytes instanceof ArrayBuffer/, "Restart must reuse persisted compressed dataset bytes.");
assert.match(runtime, /await persist\(\{ status: "downloaded", bytes: compressed \}\);[\s\S]*decodeDataset\(datasetId, compressed, metadata\)/,
  "Downloaded bytes must be durable before decompression/schema validation.");
assert.match(runtime, /markSnapshotTransfersCommitted\(release\.releaseId, SNAPSHOT_DATASET_IDS\)/,
  "Temporary transfer bytes must be released only after Shared Cache read-back.");

assert.match(cache, /withTransaction<void>\('readwrite'[\s\S]*store\.put\(record\)/);
assert.match(cache, /moduleIds\.has\(record\.moduleId\)/, "Logout must preserve shared snapshot datasets.");
assert.match(runtime, /new WebSocket\(endpoint, \[APP_PROTOCOL, "bearer\." \+ token\]\)/, "Snapshot runtime must use the authenticated MAIN WebSocket channel.");
assert.match(runtime, /scheduleReconnect/, "Snapshot runtime must recover a lost WebSocket connection.");
assert.match(runtime, /pendingRelease/, "Snapshot runtime must queue and process release signals.");
assert.match(worker, /url\.pathname === "\/ws"/, "Worker must retain the authenticated WebSocket route.");
assert.match(worker, /server\.send\(JSON\.stringify\(latest\)\)/, "Durable Object must send its persisted latest release on connect.");
assert.doesNotMatch(runtime, /\/v1\/latest/, "Runtime must not perform repeated HTTP latest-release discovery.");
assert.doesNotMatch(worker, /url\.pathname === "\/v1\/latest"/, "Worker must not expose the unused HTTP discovery route.");
assert.doesNotMatch(runtime, /setInterval\s*\(/, "Snapshot runtime must not poll.");
assert.match(runtime, /commitSnapshotDatasets\(/);
assert.match(app, /startSnapshotReleaseRuntime/);
assert.match(seasonal, /Danh mục sản phẩm Tết/);
assert.match(seasonal, /Hamper Kit/);
assert.match(seasonal, /Hamper tự chọn/);
assert.match(seasonal, /HamperBuilder/);
assert.match(seasonalSync, /startSharedDatasetConsumer/,
  "Seasonal owns the app-scoped source Shared Cache consumer lifecycle.");
assert.match(seasonalSync, /datasetIds: \[SEASONAL_CATALOG_DATASET_ID\]/);
assert.match(seasonalCache, /parseSeasonalCatalogRows/);
assert.match(seasonalCache, /rowStore\.put\(row\)/,
  "Seasonal cache writes only added or changed normalized rows.");
assert.match(seasonalCache, /rowStore\.delete\(\[SEASONAL_CATALOG_DATASET_ID, oldRow\.rowId\]\)/,
  "Seasonal cache removes only rows absent from the new committed source.");
assert.match(seasonalCache, /sourceCommitId/);
assert.match(seasonalCache, /identityAmbiguous/);
assert.match(seasonalCache, /rowSetFingerprint/);
assert.match(seasonalCache, /sourceColumns: rawRow\.slice\(\)/,
  "Seasonal cache retains every source column for future consumers.");
assert.match(hamperCatalogSync, /getSeasonalCatalogSnapshot/);
assert.match(hamperCatalogSync, /reconcileHamperSnapshot/);
assert.doesNotMatch(hamperCatalogSync, /parseTonGiaDataset|startSharedDatasetConsumer/,
  "Hamper is a consumer of the Seasonal cache, not a second source parser.");
assert.match(app, /startSeasonalCatalogSync/);
assert.match(app, /startHamperCatalogSync/,
  "Hamper derived-cache synchronization must be owned by the authenticated app runtime, not its route.");
assert.match(app, /if \(!employee\) return/,
  "Local feature consumers must not be gated on Supabase availability.");
assert.match(app, /if \(authClient\)/,
  "Only network Snapshot transfer requires an authenticated Supabase client.");
assert.match(app, /startSharedDatasetEventBridge/);
assert.match(cache, /new BroadcastChannel\(SHARED_DATASETS_CHANNEL_NAME\)/,
  "Committed Shared Cache versions must reach other active app tabs.");
assert.match(cache, /sharedDatasetChannel\?\.postMessage\(detail\)/);
assert.match(sharedDatasetConsumer, /getCachedSnapshotDatasets\(datasetIds\)/);
assert.match(sharedDatasetConsumer, /SHARED_DATASETS_UPDATED_EVENT/);
assert.match(sharedDatasetConsumer, /last-known-good feature-owned cache is retained/,
  "A failed Shared Cache refresh must retain the last-known-good Feature cache.");
assert.match(sharedDatasetConsumer, /visibilitychange/);
assert.doesNotMatch(sharedDatasetConsumer, /setInterval/,
  'Shared Cache recovery must use lifecycle events, not periodic polling.');
assert.match(sharedDatasetConsumer, /requestSharedDatasetReconciliation/);
assert.match(sharedDatasetConsumer, /pageshow/);
assert.match(hamperWorkspace, /requestSharedDatasetReconciliation\(\['ton-gia'\]\)/);
assert.match(sharedDatasetConsumer, /scheduleRetry/);
assert.match(sharedDatasetConsumer, /rerunRequested/);
assert.match(hamperCatalogSync, /commitHamperCatalogCache/);
assert.match(hamperCatalogSync, /HAMPER_CATALOG_PROCESSOR_VERSION/);
assert.match(hamperLocalStore, /processorVersion: HAMPER_CATALOG_PROCESSOR_VERSION/);
assert.match(hamperLocalStore, /readBack\.result\.processorVersion !== next\.processorVersion/,
  "The Feature Cache processed marker must be verified in the same commit transaction as its output.");
assert.match(hamperCatalogSync, /hasSameHamperSnapshotIdentity/,
  "Hamper must skip processing only when the complete source and processor identity matches.");
assert.match(hamperSnapshotDiff, /current\.sourceCachedAt === incoming\.sourceCachedAt/);
assert.match(hamperSnapshotDiff, /current\.sourceCommitId === incoming\.sourceCommitId/);
assert.match(hamperSnapshotDiff, /current\.sourceDerivedSchemaVersion === incoming\.schemaVersion/);
assert.match(hamperSnapshotDiff, /current\.sourceDerivedProcessorVersion === incoming\.processorVersion/);
assert.match(hamperSnapshotDiff, /current\.processorVersion === hamperProcessorVersion/);
assert.match(hamperLocalStore, /sourceCachedAt: input\.sourceCachedAt/);
assert.match(hamperLocalStore, /resolve\(true\)/,
  "The Feature Cache output and processed source identity must be verified before the consumer emits an update.");
assert.match(hamperCatalogSync, /HAMPER_CATALOG_CACHE_UPDATED_EVENT/);
assert.match(hamperCatalogSync, /window\.dispatchEvent\(new CustomEvent\(HAMPER_CATALOG_CACHE_UPDATED_EVENT/ ,
  "The app-scoped consumer must notify an active feature view only after its derived cache commits.");
assert.match(hamperWorkspace, /HAMPER_CATALOG_CACHE_UPDATED_EVENT/);
assert.match(hamperWorkspace, /getHamperCatalogCache/);
assert.match(hamperWorkspace, /const stockExceeded = !product \|\| product\.stock === null \|\| draft\.quantity > product\.stock/,
  "A committed catalog change must recalculate stock constraints for the active draft.");
assert.match(hamperPanel, /line\.stockExceeded &&/);
assert.match(hamperPanel, /hasStockIssue && <div[^>]*role="alert"/,
  "An active Hamper workspace must surface an actionable business warning when the latest stock invalidates a selected quantity.");
assert.doesNotMatch(hamperWorkspace, /parseTonGiaDataset|commitHamperCatalogCache|getCachedSnapshotDatasets/,
  "The route may hydrate committed feature cache but must not own source parsing or background recomputation.");
assert.match(hamperCatalogSync, /sourceCachedAt/);
assert.match(hamperCatalogSync, /sourceSchemaVersion/);
assert.match(hamperLocalStore, /sourceCachedAt/);
assert.match(hamperLocalStore, /sourceSchemaVersion/);
assert.match(hamperLocalStore, /sourceDerivedSchemaVersion/);
assert.match(hamperLocalStore, /sourceDerivedProcessorVersion/);
assert.match(hamperLocalStore, /diffSummary/);
assert.match(pricing, /sourceFingerprint/);
assert.match(pricing, /sourceColumnsFingerprint/);
assert.match(pricing, /sourceMetadataFingerprint/);
assert.match(pricing, /sourceRegularPriceRaw/);
assert.match(hamperSnapshotDiff, /processorRebuildRows/);
assert.match(hamperSnapshotDiff, /barcode-changed-or-row-multiplicity-changed/);
assert.match(hamperSnapshotDiff, /unknownPreviousRows/);
assert.match(hamperSnapshotDiff, /unknownCurrentRows/);
assert.match(hamperLocalStore, /resolve\(false\)/,
  "Concurrent tabs must not write the same source+processor identity twice.");
assert.doesNotMatch(hamperWorkspace, /SHARED_DATASETS_UPDATED_EVENT/,
  "Hamper route must not own background source-data synchronization.");
assert.match(hamperRepository, /save_tet_hamper/);
assert.match(hamperWorkspace, /registerExitGuard/);
assert.match(hamperWorkspace, /status: 'block'/,
  "Journey navigation must stay blocked while the shared save transaction is pending.");
assert.match(hamper, /BarcodeScanner/);
assert.match(hamper, /isScannerSupportedDevice/);
assert.match(hamper, /useHamperCatalogWorkingSession/);
assert.match(hamper, /WorkingSessionSummary/);
assert.match(hamper, /vm\.results\.map/);
assert.match(hamper, /function ProductDetail/);
assert.match(hamper, /activeLines\.map/);
assert.match(hamper, /!vm\.catalogReady/);
assert.match(hamper, /useMotionSheetPresence\(vm\.destinationOpen/);
assert.match(hamper, /useModalFocus<HTMLElement>\(destinationMotion\.isPresent/);
assert.match(hamper, /ref=\{destinationRef\}/);
assert.match(hamper, /hamper-vs01__mobile-detail/);
assert.match(hamper, /hamper-vs01__destination-layer/);
assert.match(hamper, /isMobileViewport && detailMotion\.isPresent/);
assert.match(hamper, /workingPanelRef/);
assert.match(hamper, /normalizeCustomerPhone/);
assert.match(hamper, /Số lượng dự kiến cao hơn tồn hiện tại/);
assert.match(hamper, /Thao tác này không giữ hoặc xuất hàng/);
assert.match(hamper, /<MotionSheet/);
assert.match(hamper, /MotionCascade/);
assert.match(hamper, /MotionButton/);
assert.match(hamper, /from '\.\.\/\.\.\/\.\.\/shared\/icons'/);
assert.doesNotMatch(hamper, /supabaseClient|client\.rpc\(|client\.channel/);
assert.match(hamperDraftExperience, /getHamperCatalogCache/);
assert.match(hamperDraftExperience, /checkpointWorkingSession/);
assert.match(hamperDraftExperience, /getActiveWorkingSession/);
assert.match(hamperDraftExperience, /sessionLoadSequenceRef/);
assert.match(hamperDraftExperience, /currentOwnerIdRef/);
assert.match(hamperDraftExperience, /authStateSequenceRef/);
assert.match(hamperDraftExperience, /ownerId !== currentOwnerIdRef\.current/);
assert.doesNotMatch(hamperDraftExperience, /product\.stock <= 0|pendingQuantity > product\.stock/);
assert.match(hamperDraftExperience, /onAuthStateChange/);
assert.doesNotMatch(hamperDraftExperience, /client\.rpc\(|startHamperCatalogSync/);
assert.match(hamperCss, /prefers-reduced-motion: reduce/);
assert.doesNotMatch(hamperCss, /\\n/, "Hamper stylesheet must use real line breaks, not literal \n sequences.");
assert.match(hamperCss, /--font-family-ui/);
assert.match(hamperCss, /--color-brand-primary/);
assert.match(hamperCss, /--space-/);
assert.match(hamperCss, /--elevation-/);
assert.match(hamperCss, /--hamper-accent-wash/);
assert.match(hamperWorkspace, /accountSwitchBlocked/);
assert.match(hamperWorkspace, /registerExitGuard/);
assert.match(hamperWorkspace, /status: 'block'/);
assert.match(hamperSync, /private: true/);
assert.match(hamperSync, /replay: \{ since, limit: 100 \}/);
assert.match(hamperSync, /event: 'hamper.changed'/,
  "The legacy Broadcast topic remains only for older app clients during the cutover.");
assert.match(hamperSync, /event: 'collection.changed'/);
assert.match(hamperCollectionSync, /subscribeToHamperCollectionChanges/);
assert.match(hamperCollectionSync, /client\.auth\.onAuthStateChange/);
assert.match(hamperCollectionSync, /REPLAY_RETENTION_MS/);
assert.match(hamperCollectionSync, /getSavedHamperCollection\(client, payload\.collectionId\)/);
assert.match(hamperCollectionSync, /replayedCount >= 100/);
assert.match(hamperCollectionSync, /72 \* 60 \* 60 \* 1000/);
assert.match(hamperCollectionSync, /Date\.parse\(payload\.updatedAt\)/);
assert.match(hamperCollectionSync, /upsertHamperSharedSummary\(HAMPER_SHARED_CACHE_SCOPE, summary, eventAt\)/);
assert.match(hamperCollectionSync, /commitHamperSharedDetail/);
assert.match(hamperWorkspace, /if \(cachedIndex\) applyEntries\(cachedIndex\.entries\)/,
  "A valid shared-list cache hit must hydrate the library before the app-scoped subscriber catches up.");
assert.match(hamperWorkspace, /setSharedListReady\(true\)/);
assert.match(hamperWorkspace, /getSavedHamperCollectionSyncSnapshot\(client\)/);
assert.match(hamperWorkspace, /getSavedHamperCollection\(client, hamperId\)/);
assert.doesNotMatch(hamperWorkspace, /subscribeToHamperChanges/);
assert.doesNotMatch(hamperWorkspace, /payload\.hamper/);
assert.doesNotMatch(hamperWorkspace, /payload\.requiresSnapshot/);
assert.match(hamperWorkspace, /setConflict\(true\)/,
  "A remote update to the active draft must be surfaced as a revision conflict.");
assert.match(pricing, /captureHamperPriceBaseline/);
assert.match(pricing, /hasHamperPriceChanged/);
assert.match(hamperWorkspace, /captureHamperPriceBaseline/);
assert.match(hamperWorkspace, /const itemsPayload: HamperSaveItemInput\[\] = \[\]/);
assert.match(hamperWorkspace, /applied_price: appliedPrice/);
assert.match(hamperWorkspace, /product\.price\.valid/);

assert.match(hamperWorkspace, /commitHamperSharedSnapshot/);
assert.doesNotMatch(hamperWorkspace, /getSavedHamperDetail/);
assert.match(hamperWorkspace, /getHamperSharedDetail\(HAMPER_SHARED_CACHE_SCOPE, hamperId\)/);
assert.match(hamperRepository, /client\.rpc\('get_tet_hamper_sync_snapshot'/);
assert.match(hamperRepository, /client\.rpc\('archive_tet_hamper'/);
assert.match(hamperRepository, /client\.rpc\('save_tet_hamper'/);
assert.doesNotMatch(hamper, /client\.rpc\(/,
  "HamperBuilder must not own direct Supabase RPC calls.");
assert.match(hamperWorkspace, /commitHamperSharedDetail\(HAMPER_SHARED_CACHE_SCOPE, saved\)/,
  "A successful legacy save must cache the authoritative nested aggregate returned by the Collection read RPC.");
assert.doesNotMatch(hamperWorkspace, /loadHamperDetails\(savedId\)/,
  "Saving must not issue a read-after-write detail query.");
assert.doesNotMatch(hamperWorkspace, /\.from\(['"]tet_hampers['"]\)|\.from\(['"]tet_hamper_items['"]\)/,
  "Shared reads must use the local cache and one full-snapshot bootstrap, never direct table reads.");
assert.match(hamperWorkspace, /archiveSavedHamper/);
assert.match(hamperWorkspace, /p_expected_revision: target\.revision/);
assert.match(hamperWorkspace, /status: 'archived'/);
assert.match(hamperLibrary, /onArchiveHamper/);
assert.match(hamperLibrary, /isOffline: boolean/);
assert.match(hamperWorkspace, /if \(isOffline \|\| !navigator\.onLine\)/);
assert.match(hamperArchiveDialog, /disabled=\{busy \|\| offline\}/);


assert.match(hamperArchiveDialog, /role="alertdialog"/);
assert.match(hamperArchiveDialog, /useModalFocus/);
assert.match(hamperArchiveDialog, /MotionPresence/);
assert.match(hamperArchiveMutation, /create or replace function public\.archive_tet_hamper/);
assert.match(hamperArchiveSecurity, /create or replace function private\.archive_tet_hamper_impl/);
assert.match(hamperArchiveSecurity, /create or replace function public\.archive_tet_hamper/);
assert.match(hamperArchiveSecurity, /security invoker/i);
assert.match(hamperArchiveSecurity, /security definer/i);
assert.match(hamperWorkspace, /setWorkspaceView\('library'\)/);
assert.match(hamperDetail, /tet-hamper-detail-layer/);
assert.match(hamper, /hamper-vs01__mobile-detail/);
assert.doesNotMatch(hamper + hamperWorkspace, /showLeavePrompt|discardDraftAndBack/,
  "Leaving the builder for its library must preserve the local draft.");
assert.match(hamperCss, /var\(--font-family-ui\)/);
assert.match(hamperCss, /var\(--color-brand-primary\)/);
const hamperPresentation = [hamper].join('\n');
// Native semantic buttons are used for local controls; primary actions use MotionButton.
assert.match(hamperPresentation, /<MotionButton variant=/);
assert.match(hamperPresentation, /<MotionButton variant=/);
assert.match(hamperPresentation, /<Icon icon=/);
assert.match(motionSheetPresence, /prefersReducedMotion/);
const hamperCssSelectors = new Set([...hamperCss.matchAll(/\.([A-Za-z_][\w-]*)/g)]
  .map((match) => match[1])
  .filter((selector) => selector.startsWith("hamper-vs01")));
const hamperUsedClasses = new Set([...hamperPresentation.matchAll(/["'\`]([^"'\`]*hamper-vs01[^"'\`]*)["'\`]/g)]
  .flatMap((match) => match[1].split(/\s+/))
  .filter((className) => className.startsWith("hamper-vs01")));
assert.deepEqual(
  [...hamperCssSelectors].filter((selector) => !hamperUsedClasses.has(selector)),
  [],
  "Hamper stylesheet must not retain unused/legacy selectors.",
);
assert.doesNotMatch(hamperCss, /#[0-9a-f]{3,8}\b|rgba?\(/i,
  "Hamper presentation must use RetailOS semantic tokens, not hardcoded colors.");
assert.match(hamperBroadcast, /deferrable initially deferred/i);
assert.match(hamperBroadcast, /'itemCount'/);
assert.match(hamperBroadcast, /'createdAt'/);
assert.match(hamperSnapshotSync, /security invoker/i);
assert.match(hamperSnapshotSync, /get_tet_hamper_sync_snapshot/);
assert.match(hamperSnapshotSync, /requiresSnapshot/);
assert.match(hamperDropRead, /drop function public\.list_tet_hampers/);
assert.match(hamperDropRead, /drop function public\.get_tet_hamper_detail/);
assert.match(hamperLedgerRls, /alter table private\.tet_hamper_mutations enable row level security/i);
assert.match(hamperLedgerRls, /revoke all on table private\.tet_hamper_mutations from public, anon, authenticated/i);
assert.match(hamperExperience, /Hamper tự chọn/);
assert.match(hamperExperience, /Current ED implementation — HMP-RD-05 VS-01/);
assert.match(hamperRebuild, /scope/i);
assert.doesNotMatch(hamper + hamperWorkspace, /setInterval\s*\(/,
  "Shared Hamper updates must not use polling.");
assert.match(hamperWorkspace, /useDeferredValue/);
assert.match(pricing, /searchText: normalizeSearch/);
assert.match(pricing, /parseDisplayedPrice/);
assert.match(seasonalCache, /parseSeasonalStock/);
assert.match(seasonalCache, /GIÁ BÁN HIỂN THỊ/,
  "The source header contract belongs to the shared Seasonal processor.");
assert.doesNotMatch(pricing, /row\[5\].*fallback|GIÁ BÁN.*fallback/,
  "GIÁ BÁN must never silently replace GIÁ BÁN HIỂN THỊ.");
assert.match(hamperSchema, /alter table public\.tet_hampers enable row level security/);
assert.match(hamperSchema, /alter table public\.tet_hamper_items enable row level security/);
assert.match(hamperSchema, /private\.retailos_can_access_operational_data/);
assert.match(hamperSchema, /realtime\.send/);
assert.match(hamperSchema, /hamper\.changed/);
assert.match(hamperSchema, /pg_advisory_xact_lock/);
assert.match(hamperSchema, /HAMPer_REVISION_CONFLICT/);
assert.match(hamperSchema, /tet_hampers_broadcast_after_commit/);
assert.match(hamperSecurity, /security invoker/i,
  "The public mutation entry point must not be a SECURITY DEFINER function.");
assert.match(hamperSecurity, /private\.save_tet_hamper_impl/);
assert.match(hamperSecurity, /security definer/i,
  "The privileged implementation must remain isolated in the non-exposed private schema.");
assert.match(hamperSecurity, /revoke all on function private\.save_tet_hamper_impl/);
assert.doesNotMatch(hamperSchema, /grant insert, update, delete on table public\.tet_hampers|grant all on table public\.tet_hampers to authenticated/);
assert.match(hamperRevisionGuard, /p_expected_revision is null or p_expected_revision < 0/);
assert.match(hamperRevisionGuard, /HAMPer_REVISION_CONFLICT/);
assert.match(hamperMultiRowMigration, /drop constraint if exists tet_hamper_items_hamper_goldcode_unique/i,
  "P2 must remove the obsolete (hamper_id, GOLDCODE) uniqueness constraint.");
assert.match(hamperMultiRowMigration, /create index if not exists tet_hamper_items_hamper_goldcode_idx/i,
  "P2 must retain efficient per-Hamper/GOLDCODE lookup without enforcing uniqueness.");
assert.match(hamperMultiRowMigration, /create or replace function private\.save_tet_hamper_impl/i);
assert.doesNotMatch(hamperMultiRowMigration, /v_distinct_count|count\(distinct[^)]*goldcode|Duplicate GOLDCODE entries must be merged/i,
  "The save RPC must accept separate rows with the same GOLDCODE.");
assert.match(hamperMultiRowMigration, /pg_advisory_xact_lock/);
assert.match(hamperMultiRowMigration, /HAMPer_REVISION_CONFLICT/);
assert.match(hamperMultiRowMigration, /security definer/i);
assert.match(hamperMultiRowMigration, /revoke all on function private\.save_tet_hamper_impl/i);
assert.match(hamperMultiRowMigration, /grant execute on function private\.save_tet_hamper_impl[^\n]*to authenticated/i);
assert.match(hamperMultiRowMigration, /delete from public\.tet_hamper_items[\s\S]*insert into public\.tet_hamper_items/,
  "Saving remains an atomic full replacement of the selected hamper's line set.");
assert.match(hamperLocalStore, /new Set\(items\.map\(\(item\) => item\.id\)\)/,
  "The local committed snapshot validates row UUID identity, not GOLDCODE uniqueness.");
assert.doesNotMatch(hamperLocalStore, /new Set\(hamper\.items\.map\(\(item\) => item\.goldcode\)\)/);
assert.doesNotMatch(hamperLocalStore, /new Set\(state\.pendingMutation\.items\.map\(\(item\) => item\.goldcode\)\)/,
  "Pending save recovery must preserve multiple selected rows that share a GOLDCODE.");
assert.doesNotMatch(hamperWorkspace, /hasDuplicateGoldcodeLines/,
  "P2 removes the temporary client-side save restriction for repeated GOLDCODE rows.");
assert.match(runtime, /DATASET_REQUEST_TIMEOUT_MS = 45_000/,
  "Each dataset download must have a bounded request/body timeout.");
assert.match(runtime, /retryCount = Math\.min\(retryCount \+ 1, 6\)/,
  "Release retry must retain the candidate with capped exponential backoff instead of exhausting after a fixed number of attempts.");
assert.doesNotMatch(runtime, /retryCount <= 3/);
assert.match(runtime, /const handleOnline = \(\) => \{/,
  "An online transition must wake a pending release retry.");
assert.match(runtime, /if \(controller\.signal\.aborted\) throw controller\.signal\.reason \?\? error;/,
  "A superseded release must not be recorded as a failed dataset transfer.");
assert.match(runtime, /if \(error instanceof DOMException && error\.name === 'AbortError'\) throw error;/,
  "An independently aborted request must not be recorded as a failed dataset transfer.");

assert.match(worker, /class SnapshotHub/);
assert.match(worker, /env\.SNAPSHOTS\.put/);
assert.match(worker, /env\.SNAPSHOT_HUB/);
assert.match(publisher, /run_STEP7_PUBLISH_SNAPSHOT/);
assert.match(publisher, /Utilities\.gzip/);
assert.match(publisher, /R7_SOURCE_SPREADSHEET_ID = "1OfnElk3tkMb1tEgnHhKc9RikNtN3mosNvEy60CncgtM"/);
assert.match(publisher, /SpreadsheetApp\.openById\(R7_SOURCE_SPREADSHEET_ID\)/);
assert.doesNotMatch(publisher, /ID_TON_GIA3/, "STEP7 must not depend on a global declared in another project file.");
assert.doesNotMatch(publisher, /PUBLISH_SECRET\s*=\s*["']/);

assert.match(runtime, /document\.visibilityState === "visible"/, "Foreground recovery must reconnect only when the WebSocket is missing or closed.");
assert.match(runtime, /getCachedSnapshotDatasets\(SNAPSHOT_DATASET_IDS\)/, "Runtime must compare discovered release against local cache.");

assert.match(cache, /moduleId: datasetCacheKey\(dataset\.datasetId\)/, "A new release must replace the active record at the same dataset key.");
assert.match(cache, /store\.put\(record\)/, "Shared dataset activation must use IndexedDB put semantics on the stable key.");
assert.match(cache, /withTransaction<void>\('readwrite'[\s\S]*store\.put\(record\)/, "All active dataset replacements must remain in one read-write transaction.");



assert.match(runtime, /const verified = persisted\.length === SNAPSHOT_DATASET_IDS\.length/);
assert.match(cache, /verifyReadBack\?: \(records: readonly CachedSnapshotDataset\[\]\) => void/,
  "Shared Cache read-back verification must run inside the active transaction.");
assert.match(cache, /store\.get\(expected\.moduleId\)/,
  "Commit must read back every written record before the transaction completes.");
assert.match(cache, /abortWithError\(error\)/,
  "A failed read-back verifier must abort the transaction and preserve the previous active records.");
assert.match(runtime, /if \(!verified\) \{/);
assert.match(runtime, /previous Shared Cache retained/);
assert.match(runtime, /markSnapshotTransfersSuperseded/,
  "A stale cross-tab candidate must release its temporary staged bytes.");
assert.match(runtime, /if \(pendingRelease && retryTimer === null && !stopped\)[\s\S]*queueMicrotask\(\(\) => \{ void processPendingRelease\(\); \}\)/, "A queued release must be drained after the active processor exits.");
assert.match(runtime, /function isValidSnapshotDate/);
assert.match(runtime, /Object\.keys\(release\.datasets\)/, "Release manifest must contain exactly the supported dataset set.");
assert.match(runtime, /function isNewerRelease/, "Out-of-order release signals must be rejected.");
assert.match(runtime, /activeDownload\.abort\(new DOMException\("A newer Snapshot release was received\."/,
  "A newer release must cancel an older candidate before activation.");
assert.match(cache, /options\.signal\?\.addEventListener\('abort', abortForSignal/);
assert.match(cache, /SHARED_DATASETS_UPDATED_EVENT = 'retailos:shared-datasets-updated'/,
  "Shared Cache has a dedicated generic event, separate from legacy module snapshots.");
assert.match(cache, /new CustomEvent\(SHARED_DATASETS_UPDATED_EVENT/);
assert.match(cache, /new Event\(MODULE_SNAPSHOTS_UPDATED_EVENT\)/,
  "Legacy module synchronization retains its existing event contract.");
assert.match(cache, /options\.emitEvent !== false/, "The runtime must be able to defer events until after read-back.");
assert.match(runtime, /emitEvent: false[\s\S]*signal: controller\.signal/);
assert.match(runtime, /await markSnapshotTransfersCommitted\(release\.releaseId, SNAPSHOT_DATASET_IDS\);[\s\S]*dispatchSnapshotDatasetsUpdated\(release\.releaseId/,
  "Event emission must follow transfer journal commit.");
assert.match(runtime, /dataset\.snapshotDate === release\.snapshotDate/);
assert.match(runtime, /dataset\.data\.slice\(1\)\.every\(\(row\) => Array\.isArray\(row\) && row\.length === expected\.columns\)/,
  "Read-back must verify every row width.");

assert.match(hamperLocalStore, /working-drafts/);
assert.match(hamperLocalStore, /active-working-drafts/);
assert.match(hamperDraftStore, /resolveHamperWorkingDraftCommitIntent/);
assert.match(hamperDraftStore, /rejectHamperWorkingDraftCommitIntent/);
assert.match(hamperDraftStore, /intent\.collectionId === null/);
assert.match(hamperCommitCoordinator, /commitSavedHamperCollection/);
assert.match(hamperCommitCoordinator, /getSavedHamperCollection/);
assert.match(hamperCommitCoordinator, /resolveHamperWorkingDraftCommitIntent/);
assert.match(hamperCommitCoordinator, /rejectHamperWorkingDraftCommitIntent/);
assert.match(hamperCommitCoordinator, /payloadFingerprint/);
assert.match(hamperCommitCoordinator, /frozenPayload/);
assert.match(hamperCommitCoordinator, /receipt/);
assert.match(hamperCommitCoordinator, /persistWorkingCommitRecovery/);
assert.match(hamperWorkingSessionAdapter, /workingSessionId/);
assert.match(hamperWorkingSessionAdapter, /startWorkingSession/);
assert.match(hamperWorkingSessionAdapter, /persistWorkingCommitRecovery/);
assert.doesNotMatch(hamperWorkingSessionAdapter, /DATABASE_VERSION\s*=\s*6/);
assert.match(hamperDraftExperience, /savedItem: captureWorkingProductSnapshot/);
assert.match(hamperDraftExperience, /snapshot_release_id: catalogMeta\.releaseId/);
assert.match(hamper, /HamperWorkingSessionRecoveryView/);
assert.match(hamper, /commitActiveWorkingSession/);
assert.doesNotMatch(hamper, /HamperDraftLibraryView/);
assert.match(hamperRecoveryView, /Bỏ công việc chưa xác nhận/);
assert.doesNotMatch(hamperRecoveryView, /onRename|renameDraft/);
assert.match(hamperCss, /hamper-vs01__review-sheet/);
assert.match(hamperCss, /hamper-vs01__collection-review-entry/);
assert.match(hamperCommitCoordinatorTest, /same request ID/);
assert.match(hamperCommitCoordinatorTest, /network outcome unknown/);
assert.match(hamperDraftStore, /HAMper_COMMIT_INTENT_UNRESOLVED/);
assert.match(hamperRepository, /commit_tet_hamper_collection/);
assert.match(hamperRepository, /get_tet_hamper_collection_sync_snapshot/);
assert.match(hamperSync, /event: 'collection.changed'/);
assert.match(hamperCollectionSync, /getSavedHamperCollection\(client, payload\.collectionId\)/,
  "A Realtime payload is only an invalidation hint; committed cache content must come from an authoritative RPC.");
assert.match(hamperCollectionSync, /commitHamperSharedDetail/);
assert.match(hamperCollectionSync, /commitHamperSharedSnapshot/);
assert.match(hamperWorkspace, /HAMPER_COLLECTION_CACHE_UPDATED_EVENT/);
assert.match(hamperWorkspace, /getSavedHamperCollection\(client, hamperId\)/);
assert.doesNotMatch(hamperWorkspace, /subscribeToHamperChanges/);
assert.doesNotMatch(hamperWorkspace, /payload\.hamper/);
assert.doesNotMatch(hamperCollectionSync, /payload\.collection\s*\|\|\s*payload\.hamper/,
  "The nested subscriber must never trust event payloads as Collection state.");
assert.match(app, /startHamperCollectionSync/);
assert.match(hamperNestedMigration, /create table public\.tet_hamper_gift_sets/);
assert.match(hamperNestedMigration, /create table public\.tet_hamper_product_lines/);
assert.match(hamperNestedMigration, /extensions\.digest/);
assert.match(hamperNestedMigration, /tet_hamper_collection_mutations/);
assert.match(hamperNestedCompatMigration, /HAMPer_CLIENT_UPGRADE_REQUIRED/);
assert.match(hamperNestedCompatMigration, /collection\.changed/);
assert.match(hamperNestedCompatMigration, /tet-hamper-collections/);
assert.match(hamperCustomerConstraintMigration, /customer_name is not null/);
assert.match(hamperMutationActorIndexMigration, /actor_user_id/);
assert.match(hamperNestedReadMigration, /'giftSets'/);
assert.match(hamperNestedReadMigration, /'items'/);
assert.match(hamperNestedSqlTest, /GOLDCODE uniqueness was reintroduced/);
assert.match(hamperLegacyNestedProjectionMigration, /tet_hamper_collections_receive_private_broadcast/);
assert.match(hamperLegacyNestedProjectionMigration, /collection.changed/);
assert.match(hamperLegacyNestedProjectionMigration, /insert into public.tet_hamper_product_lines/);
assert.doesNotMatch(hamperLegacyNestedProjectionMigration, /Duplicate GOLDCODE entries must be merged/);
assert.match(hamperArchiveTombstoneMigration, /customer',null/);
assert.match(hamperArchiveTombstoneMigration, /drop index if exists public\.tet_hamper_product_lines_goldcode_idx/);
assert.match(hamperArchiveTombstoneMigration, /Archived rows are reconciliation tombstones/);
assert.match(hamperLegacyBroadcastMigration, /requiresSnapshot/);
assert.match(hamperLegacyBroadcastMigration, /collection\.changed/);
assert.equal(fs.existsSync(hamperLegacyBroadcastMigrationPath), true, "Canonical invalidation-only migration must match the live DEV migration ledger.");
assert.equal(fs.existsSync("supabase/migrations/20261215164720_tet_hamper_legacy_broadcast_invalidation_only.sql"), false, "Do not retain the same migration under the drifted version.");
assert.match(hamperLegacyBroadcastMigrationPath, /20261215170119/);
assert.doesNotMatch(hamperLegacyBroadcastMigrationPath, /20261215164720/);
assert.match(accountDirectorySecurityTest, /account_directory_revision must keep RLS enabled/);
assert.match(accountDirectorySecurityTest, /Client roles must not access account_directory_revision directly/);
assert.match(accountDirectorySecurityTest, /employee_accounts_directory_revision/);
assert.match(accountDirectorySecurityTest, /Do not add client RLS policies/);
assert.match(hamperLegacyBroadcastMigration, /collection\.changed/);
assert.doesNotMatch(hamperLegacyBroadcastMigration, /jsonb_agg/);
assert.match(hamperLegacyProjectionMigration, /tet_hamper_collections_receive_private_broadcast/);
assert.match(hamperLegacyProjectionMigration, /tet_hamper_product_lines/);
assert.doesNotMatch(hamperLegacyProjectionMigration, /Duplicate GOLDCODE entries must be merged/);

console.log("RetailOS operational snapshot release contracts passed.");
