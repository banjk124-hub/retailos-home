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

/** Each mounted Page stages its own navigation intent; the Shell renders the committed Page's registration. */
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

/**
 * Navigation is a persistent Shell surface. During a Page transaction, keep
 * both Page-owned navigation models mounted and cross-fade them in place.
 * The Shell never participates in the Page's horizontal pan.
 */
export function PersistentShellNavigation({ platform }: { platform: RetailPlatform }) {
  const context = useContext(ShellNavigationContext);
  const journey = useJourneySnapshot();
  const destination = getActiveJourneyDestination(journey);
  const activePageInstanceId = journey.activePageInstanceId;
  const activeRegistration = activePageInstanceId
    ? context?.registrations.get(activePageInstanceId) ?? null
    : null;
  const transition = journey.transition;

  const renderLayer = (
    layerDestination: typeof destination,
    registration: Registration | null,
    key: string,
    role: 'stable' | 'exit' | 'enter',
    inert: boolean,
  ) => {
    const isMobileFeature = platform === 'mobile' && layerDestination.kind === 'feature';
    const layerKey = isMobileFeature ? 'mobile-feature-shortcuts' : key;
    return (
      <div
        key={layerKey}
        className={`shell-navigation-transition-layer shell-navigation-transition-layer--${platform} shell-navigation-transition-layer--${role}`}
        data-shell-navigation-role={role}
        aria-hidden={inert || undefined}
        ref={(element) => { if (element) element.inert = inert; }}
      >
        {isMobileFeature
          ? <FeatureMobileShortcuts key="mobile-feature-shortcuts-content" />
          : registration
            ? <ShellNavigation {...registration.config} platform={platform} />
            : null}
      </div>
    );
  };

  if (transition?.phase === 'transitioning') {
    const sourceRegistration = transition.sourcePageInstanceId
      ? context?.registrations.get(transition.sourcePageInstanceId) ?? null
      : activeRegistration;
    const targetRegistration = context?.registrations.get(transition.targetPageInstanceId) ?? null;

    // Feature → Feature keeps the two global shortcuts mounted as one stable
    // Shell component; only the Page content changes underneath them.
    if (platform === 'mobile' && transition.source.kind === 'feature' && transition.target.kind === 'feature') {
      return renderLayer(transition.target, targetRegistration, 'mobile-feature-shortcuts', 'stable', true);
    }

    return <>
      {renderLayer(transition.source, sourceRegistration, transition.sourcePageInstanceId ?? 'source', 'exit', true)}
      {renderLayer(transition.target, targetRegistration, transition.targetPageInstanceId, 'enter', true)}
    </>;
  }

  if (transition?.phase === 'preparing') {
    const sourceRegistration = transition.sourcePageInstanceId
      ? context?.registrations.get(transition.sourcePageInstanceId) ?? null
      : activeRegistration;
    return renderLayer(transition.source, sourceRegistration, transition.sourcePageInstanceId ?? 'source', 'stable', false);
  }

  return renderLayer(
    destination,
    activeRegistration,
    activePageInstanceId ?? 'active-shell-navigation',
    'stable',
    false,
  );
}
