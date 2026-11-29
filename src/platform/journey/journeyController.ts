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
  exitConfirmation: JourneyExitConfirmation | null;
};

export type JourneyExitConfirmation = {
  id: string;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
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

type PendingExit = {
  id: string;
  sourcePageInstanceId: string | null;
  sourceDestination: ExperienceDestination;
  registration: GuardRegistration | null;
  confirmation: JourneyExitConfirmation;
} & (
  | { kind: 'navigation'; command: JourneyNavigationCommand; targetStack: readonly JourneyStackEntry[] }
  | { kind: 'external'; onConfirm: () => void }
);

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
    exitConfirmation: null,
  };
  private listeners = new Set<Listener>();
  private guards = new Map<string, GuardRegistration>();
  private transactionSequence = 0;
  private pendingTransition: PendingTransition | null = null;
  private pendingExit: PendingExit | null = null;
  private dispatchInFlight = false;
  private externalExitInFlight = false;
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
    if (this.dispatchInFlight || this.externalExitInFlight || this.snapshot.isNavigating || this.pendingTransition || this.pendingExit) return false;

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

    const transactionId = `journey-${++this.transactionSequence}`;
    this.dispatchInFlight = true;
    try {
      const result = await this.evaluateExitPage(sourcePageInstanceId, getJourneyDestinationKey(sourceDestination));
      if (!this.isSourceCurrent(sourcePageInstanceId, sourceDestination)) return false;

      if (result.status === 'confirm') {
        this.openExitConfirmation({
          kind: 'navigation',
          command,
          targetStack,
          sourcePageInstanceId,
          sourceDestination,
          registration: sourcePageInstanceId ? this.guards.get(sourcePageInstanceId) ?? null : null,
          confirmation: this.createConfirmation(result),
          id: transactionId,
        });
        return true;
      }
      if (result.status !== 'allow') return false;

      this.startTransition(command, targetStack, sourcePageInstanceId, sourceDestination, targetEntry.destination, transactionId);
      return true;
    } catch {
      // Guard failures fail closed; no intermediate loading state was published.
      return false;
    } finally {
      this.dispatchInFlight = false;
    }
  }

  /**
   * App-owned exits (for example Logout) use the same active-Page Guard policy
   * without inventing a Login destination or transferring session ownership.
   */
  async requestExternalExit(onConfirm: () => void): Promise<boolean> {
    if (this.dispatchInFlight || this.externalExitInFlight || this.snapshot.isNavigating || this.pendingTransition || this.pendingExit) return false;
    const currentEntry = this.snapshot.stack[this.snapshot.stack.length - 1];
    if (!currentEntry) return false;
    const sourcePageInstanceId = this.snapshot.activePageInstanceId;
    const sourceDestination = currentEntry.destination;
    this.dispatchInFlight = true;
    try {
      const result = await this.evaluateExitPage(sourcePageInstanceId, getJourneyDestinationKey(sourceDestination));
      if (!this.isSourceCurrent(sourcePageInstanceId, sourceDestination)) return false;
      if (result.status === 'confirm') {
        this.openExitConfirmation({
          kind: 'external',
          onConfirm,
          sourcePageInstanceId,
          sourceDestination,
          registration: sourcePageInstanceId ? this.guards.get(sourcePageInstanceId) ?? null : null,
          confirmation: this.createConfirmation(result),
          id: `journey-external-exit-${++this.transactionSequence}`,
        });
        return true;
      }
      if (result.status !== 'allow') return false;
      this.externalExitInFlight = true;
      try {
        onConfirm();
        return true;
      } catch {
        this.externalExitInFlight = false;
        return false;
      }
    } catch {
      return false;
    } finally {
      this.dispatchInFlight = false;
    }
  }

  /** Resolve only after the shared confirmation surface has completed its exit motion. */
  resolveExitConfirmation(confirmationId: string, confirmed: boolean): boolean {
    const pending = this.pendingExit;
    if (!pending || pending.id !== confirmationId
      || this.snapshot.exitConfirmation?.id !== confirmationId) return false;
    this.pendingExit = null;

    if (!confirmed || !this.isSourceCurrent(pending.sourcePageInstanceId, pending.sourceDestination)
      || (pending.sourcePageInstanceId && this.guards.get(pending.sourcePageInstanceId) !== pending.registration)) {
      this.setSnapshot({ ...this.snapshot, isNavigating: false, exitConfirmation: null });
      return true;
    }

    if (pending.kind === 'external') {
      this.externalExitInFlight = true;
      this.setSnapshot({ ...this.snapshot, isNavigating: false, exitConfirmation: null });
      try {
        pending.onConfirm();
        return true;
      } catch {
        this.externalExitInFlight = false;
        return false;
      }
    }

    const targetEntry = pending.targetStack[pending.targetStack.length - 1];
    if (!targetEntry) {
      this.setSnapshot({ ...this.snapshot, isNavigating: false, exitConfirmation: null });
      return false;
    }
    this.startTransition(
      pending.command,
      pending.targetStack,
      pending.sourcePageInstanceId,
      pending.sourceDestination,
      targetEntry.destination,
      pending.id,
    );
    return true;
  }

  private createConfirmation(result: Extract<JourneyExitGuardResult, { status: 'confirm' }>): JourneyExitConfirmation {
    return {
      id: '',
      title: result.title,
      message: result.message,
      confirmLabel: result.confirmLabel ?? 'Rời trang',
      cancelLabel: result.cancelLabel ?? 'Ở lại',
    };
  }

  private openExitConfirmation(pending: PendingExit): void {
    const confirmation = { ...pending.confirmation, id: pending.id };
    this.pendingExit = { ...pending, confirmation };
    this.setSnapshot({ ...this.snapshot, isNavigating: true, exitConfirmation: confirmation });
  }

  private isSourceCurrent(instanceId: string | null, destination: ExperienceDestination): boolean {
    return this.snapshot.activePageInstanceId === instanceId
      && getJourneyDestinationKey(this.snapshot.stack[this.snapshot.stack.length - 1]?.destination ?? destination)
        === getJourneyDestinationKey(destination);
  }

  private startTransition(
    command: JourneyNavigationCommand,
    targetStack: readonly JourneyStackEntry[],
    sourcePageInstanceId: string | null,
    sourceDestination: ExperienceDestination,
    targetDestination: ExperienceDestination,
    transactionId?: string,
  ): void {
    const id = transactionId ?? `journey-${++this.transactionSequence}`;
    const transition: JourneyTransition = {
      id,
      source: sourceDestination,
      target: targetDestination,
      sourceKey: getJourneyDestinationKey(sourceDestination),
      targetKey: getJourneyDestinationKey(targetDestination),
      sourcePageInstanceId,
      targetPageInstanceId: `journey-page-${++this.pageSequence}`,
      direction: getJourneyTransitionDirection(command),
      phase: 'preparing',
    };
    this.pendingTransition = { id, targetStack };
    this.setSnapshot({
      ...this.snapshot,
      transition,
      exitConfirmation: null,
      lastTransition: null,
      isNavigating: true,
    });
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
      exitConfirmation: null,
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

  private async evaluateExitPage(
    instanceId: string | null,
    expectedDestinationKey: string,
  ): Promise<JourneyExitGuardResult> {
    if (!instanceId) return { status: 'allow' };
    const registration = this.guards.get(instanceId);
    if (!registration) return { status: 'allow' };
    if (registration.identity.destinationKey !== expectedDestinationKey) {
      return { status: 'block', reason: 'Page identity changed.', resolution: 'stay' };
    }

    for (let attempt = 0; attempt < 8; attempt += 1) {
      if (this.guards.get(instanceId) !== registration || this.snapshot.activePageInstanceId !== instanceId
        || registration.identity.destinationKey !== expectedDestinationKey) {
        return { status: 'block', reason: 'Page identity changed.', resolution: 'stay' };
      }
      const result = await registration.guard.evaluate();
      if (this.guards.get(instanceId) !== registration || this.snapshot.activePageInstanceId !== instanceId
        || registration.identity.destinationKey !== expectedDestinationKey) {
        return { status: 'block', reason: 'Page identity changed.', resolution: 'stay' };
      }
      if (result.status === 'allow' || result.status === 'confirm') return result;
      if (result.resolution !== 'wait' || !registration.guard.waitForSafeExit) return result;
      await registration.guard.waitForSafeExit();
    }
    return { status: 'block', reason: 'The Page did not become safe to leave.', resolution: 'stay' };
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
