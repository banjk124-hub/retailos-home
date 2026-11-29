import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { EmployeeSession } from '../../shared/domain/employee';
import type { DepartmentConfig } from '../../shared/config/departments';
import type { RetailPlatform } from '../../shared/platform/platformCapabilities';
import type { ExperienceDestination, HomeReturnContext } from './journey.types';
import { MODULE_REGISTRY } from '../../features/home/moduleRegistry';
import type { RetailModuleId } from '../../shared/domain/retailModule';

export type JourneyPageProps = {
  employee: EmployeeSession;
  department: DepartmentConfig;
  onLogout: () => void;
  isEnteringHome: boolean;
  isOffline: boolean;
  canInstall: boolean;
  onInstall: () => Promise<void> | void;
  onBootReady: () => void;
  platform: RetailPlatform;
  /** False while a Page is staged/outgoing; true only after the host promotes it. */
  isPageActive?: boolean;
  /** Ephemeral context attached to the Home stack entry when returning from a Feature Page. */
  homeReturnContext?: HomeReturnContext;
};

const HomePage = lazy(() => import('../../features/home/HomeScreen'));
const StocktakePage = lazy(() => import('../../features/stocktake/StocktakePage'));
const StocktakeImportPage = lazy(() => import('../../features/stocktake-import/StocktakeImportPage'));

/** Feature Page resolvers are added only in their bounded extraction slices. */
const FEATURE_PAGES: Partial<Record<RetailModuleId, LazyExoticComponent<ComponentType<JourneyPageProps>>>> = {
  stocktake: StocktakePage,
  'stocktake-import': StocktakeImportPage,
};

export function isJourneyDestinationResolvable(destination: ExperienceDestination): boolean {
  if (destination.kind === 'home') return true;
  const module = MODULE_REGISTRY.find((item) => item.id === destination.moduleId);
  return module?.availability === 'ready' && Boolean(FEATURE_PAGES[destination.moduleId]);
}

export function resolveJourneyPage(destination: ExperienceDestination) {
  if (destination.kind === 'home') return HomePage;
  if (!isJourneyDestinationResolvable(destination)) return null;
  return FEATURE_PAGES[destination.moduleId] ?? null;
}
