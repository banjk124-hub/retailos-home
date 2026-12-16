import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { JourneyController, type JourneyPageIdentity } from './journeyController';

const JourneyControllerContext = createContext<JourneyController | null>(null);
const JourneyPageIdentityContext = createContext<JourneyPageIdentity | null>(null);

export function JourneyControllerProvider({ children }: { children: ReactNode }) {
  const [controller] = useState(() => new JourneyController());
  return <JourneyControllerContext.Provider value={controller}>{children}</JourneyControllerContext.Provider>;
}

export function useJourneyController(): JourneyController {
  const controller = useContext(JourneyControllerContext);
  if (!controller) throw new Error('useJourneyController must be used inside JourneyControllerProvider');
  return controller;
}

export function useJourneySnapshot() {
  const controller = useJourneyController();
  return useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
}

/** Identifies one mounted Page instance; incoming and outgoing Pages never share guard ownership. */
export function JourneyPageIdentityProvider({
  identity,
  children,
}: {
  identity: JourneyPageIdentity;
  children: ReactNode;
}) {
  return <JourneyPageIdentityContext.Provider value={identity}>{children}</JourneyPageIdentityContext.Provider>;
}

export function useJourneyPageIdentity(): JourneyPageIdentity {
  const identity = useContext(JourneyPageIdentityContext);
  if (!identity) throw new Error('useJourneyPageIdentity must be used inside an ActivePageHost Page surface');
  return identity;
}

/** Optional identity for infrastructure hooks that also run in isolated feature fixtures. */
export function useOptionalJourneyPageIdentity(): JourneyPageIdentity | null {
  return useContext(JourneyPageIdentityContext);
}
