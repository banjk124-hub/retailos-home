import { startDisplayCatalogSync } from '../seasonal/hamper/displayHamperData';

/** App-session lifecycle for feature-owned derived-data consumers. */
export function startFeatureDataConsumers(): () => void {
  const stopDisplayCatalogSync = startDisplayCatalogSync();
  return () => stopDisplayCatalogSync();
}
