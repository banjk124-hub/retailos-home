/**
 * Hamper feature entry point.
 *
 * HMP-RD-05 migrates the route to the ED-owned Catalog-first experience.
 * The former single-draft builder implementation is intentionally no longer
 * mounted; legacy persistence remains isolated until its consumer/migration
 * audit authorizes retirement.
 */
export { default } from './HamperCatalogExperience';
