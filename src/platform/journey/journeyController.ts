import {
  getJourneyDestinationKey,
  getJourneyTransitionDirection,
  isSameJourneyDestination,
  type ExperienceDestination,
  type JourneyExitGuardResult,
  type JourneyNavigationCommand,
  type JourneyStackEntry,
  type JourneyTransitionDirection,
} from './journey.types';
import { isJourneyDestinationResolvable } from './journeyPageRegistry';

export type JourneyPageIdentity = {
  destinationKey: string;
  instanceId: string;
};

export type JourneyTransition = {
  id: string;
  source: ExperienceDestination;
  target: ExperienceDestination;
  sourceKey: string;
  targetKey: string;
  sourcePageInstanceId: string | null;
  targetPageInstanceId: string;
  direction: JourneyTransitionDirection;
  phase: 'preparing' | 'transitioning';
};

export type JourneySnapshot = {
  /** The committed stack. It changes only after the Page host acknowledges completion. */
  stack: readonly JourneyStackEntry[];
  direction: JourneyTransitionDirection;
  revision: number;
  activePageInstanceId: string | null;
  isNavigating: boolean;
  transition: JourneyTransition | null;
  lastTransition: { id: string; status: 'completed' | 'aborted' } | null;
};

export type JourneyExitGuard = {
  evaluate: () => JourneyExitGuardResult | Promise<JourneyExitGuardResult>;
  /** Resolves the active operation when evaluate() reports resolution: wait. */
  waitForSafeExit?: () => Promise<void>;
};

type GuardRegistration = {
  owner: string;
  guard: JourneyExitGuard;
  identity: JourneyPageIdentity;
};
type Listener = () => void;
type PendingTransition = {
  id: string;
  targetStack: readonly JourneyStackEntry[];
};

const INITIAL_STACK: readonly JourneyStackEntry[] = [{ destination: { kind: 'home' } }];

export class JourneyController {
  private snapshot: JourneySnapshot = {
    stack: INITIAL_STACK,
    direction: 'none',
    revision: 0,
    activePageInstanceId: null,
    isNavigating: false,
    transition: null,
    lastTransition: null,
  };
  private listeners = new Set<Listener>();
  private guards = new Map<string, GuardRegistration>();
  private transactionSequence = 0;
  private pendingTransition: PendingTransition | null = null;
  private pageSequence = 0;

  getSnapshot = (): JourneySnapshot => this.snapshot;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  setActivePageInstance(instanceId: string): void {
    if (this.snapshot.transition || this.snapshot.activePageInstanceId === instanceId) return;
    this.setSnapshot({ ...this.snapshot, activePageInstanceId: instanceId });
  }

  registerExitGuard(owner: string, guard: JourneyExitGuard, identity: JourneyPageIdentity): () => void {
    const registration: GuardRegistration = { owner, guard, identity };
    this.guards.set(identity.instanceId, registration);
    return () => {
      if (this.guards.get(identity.instanceId) === registration) {
        this.guards.delete(identity.instanceId);
      }
    };
  }

  async dispatch(command: JourneyNavigationCommand): Promise<boolean> {
    if (this.snapshot.isNavigating || this.pendingTransition) return false;

    const currentEntry = this.snapshot.stack[this.snapshot.stack.length - 1];
    if (!currentEntry) return false;

    if (command.kind === 'push') {
      if (!isJourneyDestinationResolvable(command.destination)) return false;
      if (isSameJourneyDestination(currentEntry.destination, command.destination)) return false;
    } else if (command.kind === 'replace') {
      if (!isJourneyDestinationResolvable(command.destination)) return false;
      if (isSameJourneyDestination(currentEntry.destination, command.destination)) return false;
    } else if (command.kind === 'popToHome') {
      if (this.snapshot.stack.length <= 1) return false;
    } else if (this.snapshot.stack.length <= 1) {
      return false;
    }

    const sourcePageInstanceId = this.snapshot.activePageInstanceId;
    const sourceDestination = currentEntry.destination;
    const targetStack = this.buildTargetStack(command);
    if (!targetStack) return false;
    const targetEntry = targetStack[targetStack.length - 1];
    if (!targetEntry || !isJourneyDestinationResolvable(targetEntry.destination)) return false;

    this.setSnapshot({ ...this.snapshot, isNavigating: true });

    try {
      if (!(await this.canExitPage(sourcePageInstanceId, getJourneyDestinationKey(sourceDestination)))) {
        this.setSnapshot({ ...this.snapshot, isNavigating: false });
        return false;
      }

      // Guard evaluation may await. Reject if the source changed while it was pending.
      if (this.snapshot.activePageInstanceId !== sourcePageInstanceId
        || getJourneyDestinationKey(this.snapshot.stack[this.snapshot.stack.length - 1]?.destination ?? sourceDestination)
          !== getJourneyDestinationKey(sourceDestination)) {
        this.setSnapshot({ ...this.snapshot, isNavigating: false });
        return false;
      }

      const id = `journey-${++this.transactionSequence}`;
      const transition: JourneyTransition = {
        id,
        source: sourceDestination,
        target: targetEntry.destination,
        sourceKey: getJourneyDestinationKey(sourceDestination),
        targetKey: getJourneyDestinationKey(targetEntry.destination),
        sourcePageInstanceId,
        targetPageInstanceId: `journey-page-${++this.pageSequence}`,
        direction: getJourneyTransitionDirection(command),
        phase: 'preparing',
      };

      // Dispatch resolves when the transaction is accepted, not when its visual
      // handoff finishes. Shell launchers can close immediately; the host owns commit/abort.
      this.pendingTransition = { id, targetStack };
      this.setSnapshot({ ...this.snapshot, transition, lastTransition: null, isNavigating: true });
      return true;
    } catch {
      // A guard failure must fail closed; the committed Page remains mounted.
      if (!this.pendingTransition) {
        this.setSnapshot({ ...this.snapshot, isNavigating: false });
      }
      return false;
    }
  }

  markTransitionReady(transactionId: string): boolean {
    const transition = this.snapshot.transition;
    if (!this.pendingTransition || this.pendingTransition.id !== transactionId
      || transition?.id !== transactionId || transition.phase !== 'preparing') return false;

    this.setSnapshot({
      ...this.snapshot,
      transition: { ...transition, phase: 'transitioning' },
    });
    return true;
  }

  completeTransition(transactionId: string): boolean {
    const transition = this.snapshot.transition;
    const pending = this.pendingTransition;
    if (!pending || pending.id !== transactionId || transition?.id !== transactionId
      || transition.phase !== 'transitioning') return false;

    this.pendingTransition = null;
    this.setSnapshot({
      stack: pending.targetStack,
      direction: transition.direction,
      revision: this.snapshot.revision + 1,
      activePageInstanceId: transition.targetPageInstanceId,
      isNavigating: false,
      transition: null,
      lastTransition: { id: transactionId, status: 'completed' },
    });
    return true;
  }

  abortTransition(transactionId: string): boolean {
    const transition = this.snapshot.transition;
    const pending = this.pendingTransition;
    if (!pending || pending.id !== transactionId || transition?.id !== transactionId) return false;

    this.pendingTransition = null;
    this.setSnapshot({
      ...this.snapshot,
      isNavigating: false,
      transition: null,
      lastTransition: { id: transactionId, status: 'aborted' },
    });
    return true;
  }

  private buildTargetStack(command: JourneyNavigationCommand): readonly JourneyStackEntry[] | null {
    const stack = [...this.snapshot.stack];
    if (command.kind === 'push') {
      const currentIndex = stack.length - 1;
      if (command.homeReturnContext && stack[currentIndex]?.destination.kind === 'home') {
        stack[currentIndex] = { ...stack[currentIndex], homeReturnContext: command.homeReturnContext };
      }
      stack.push({ destination: command.destination });
    } else if (command.kind === 'pop') {
      stack.pop();
    } else if (command.kind === 'popToHome') {
      const homeEntry = stack.find((entry) => entry.destination.kind === 'home');
      if (!homeEntry) return null;
      stack.splice(0, stack.length, homeEntry);
    } else {
      stack[stack.length - 1] = { destination: command.destination };
    }
    return stack;
  }

  private async canExitPage(instanceId: string | null, expectedDestinationKey: string): Promise<boolean> {
    if (!instanceId) return true;
    const registration = this.guards.get(instanceId);
    if (!registration) return true;
    if (registration.identity.destinationKey !== expectedDestinationKey) return false;

    for (let attempt = 0; attempt < 8; attempt += 1) {
      if (this.guards.get(instanceId) !== registration || this.snapshot.activePageInstanceId !== instanceId
        || registration.identity.destinationKey !== expectedDestinationKey) return false;
      const result = await registration.guard.evaluate();
      if (this.guards.get(instanceId) !== registration || this.snapshot.activePageInstanceId !== instanceId
        || registration.identity.destinationKey !== expectedDestinationKey) return false;
      if (result.status === 'allow') return true;
      if (result.resolution !== 'wait' || !registration.guard.waitForSafeExit) return false;
      await registration.guard.waitForSafeExit();
    }
    return false;
  }

  private setSnapshot(snapshot: JourneySnapshot) {
    this.snapshot = snapshot;
    this.listeners.forEach((listener) => listener());
  }
}

export function getActiveJourneyDestination(snapshot: JourneySnapshot): ExperienceDestination {
  return snapshot.stack[snapshot.stack.length - 1]?.destination ?? { kind: 'home' };
}

export function getActiveJourneyKey(snapshot: JourneySnapshot): string {
  return getJourneyDestinationKey(getActiveJourneyDestination(snapshot));
}
