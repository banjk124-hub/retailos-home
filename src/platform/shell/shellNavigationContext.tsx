import { createContext, useCallback, useContext, useEffect, useMemo, useState, useLayoutEffect, type ReactNode } from 'react';
import { ShellNavigation } from '../../shared/navigation/ShellNavigation';
import type { ShellNavigationProps } from '../../shared/navigation/ShellNavigation';
import type { RetailPlatform } from '../../shared/platform/platformCapabilities';
import { useJourneyPageIdentity, useJourneySnapshot } from '../journey/JourneyControllerProvider';
import type { JourneyPageIdentity } from '../journey/journeyController';
import { getActiveJourneyDestination } from '../journey/journeyController';
import { FeatureMobileShortcuts } from './FeatureMobileShortcuts';

type NavigationConfig = Omit<ShellNavigationProps, 'platform'>;
type Registration = { owner: string; config: NavigationConfig; identity: JourneyPageIdentity };
type ContextValue = {
  registrations: ReadonlyMap<string, Registration>;
  register: (owner: string, config: NavigationConfig, identity: JourneyPageIdentity) => void;
  unregister: (owner: string, instanceId: string) => void;
};

const ShellNavigationContext = createContext<ContextValue | null>(null);

export function ShellNavigationProvider({ children }: { children: ReactNode }) {
  const [registrations, setRegistrations] = useState<Map<string, Registration>>(() => new Map());
  const register = useCallback((owner: string, config: NavigationConfig, identity: JourneyPageIdentity) => {
    setRegistrations((current) => new Map(current).set(identity.instanceId, { owner, config, identity }));
  }, []);
  const unregister = useCallback((owner: string, instanceId: string) => {
    setRegistrations((current) => {
      const registration = current.get(instanceId);
      if (registration?.owner !== owner) return current;
      const next = new Map(current);
      next.delete(instanceId);
      return next;
    });
  }, []);
  const value = useMemo(() => ({ registrations, register, unregister }), [registrations, register, unregister]);

  return <ShellNavigationContext.Provider value={value}>{children}</ShellNavigationContext.Provider>;
}

/** Each mounted Page stages its own navigation intent; the Shell renders only the committed Page's registration. */
export function useShellNavigationRegistration(owner: string, config: NavigationConfig) {
  const context = useContext(ShellNavigationContext);
  const identity = useJourneyPageIdentity();
  const register = context?.register;
  const unregister = context?.unregister;
  useLayoutEffect(() => {
    register?.(owner, config, identity);
  }, [register, owner, config, identity]);
  useEffect(() => () => unregister?.(owner, identity.instanceId), [unregister, owner, identity.instanceId]);
}

export function PersistentShellNavigation({ platform }: { platform: RetailPlatform }) {
  const context = useContext(ShellNavigationContext);
  const journey = useJourneySnapshot();
  const destination = getActiveJourneyDestination(journey);
  const activePageInstanceId = journey.activePageInstanceId;
  const registration = activePageInstanceId
    ? context?.registrations.get(activePageInstanceId) ?? null
    : null;

  // Feature Pages use two independent global shortcuts on Mobile.
  // Home keeps its existing navigation/dock unchanged; Desktop and Tablet
  // retain the committed Page's Shell navigation presentation.
  if (platform === 'mobile' && destination.kind === 'feature') {
    return <FeatureMobileShortcuts />;
  }

  if (!registration) return null;
  return <ShellNavigation {...registration.config} platform={platform} />;
}
