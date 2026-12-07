import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/platform/journey/journeyController.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

const module = { exports: {} };
const helpers = {
  getJourneyDestinationKey: (destination) => destination.kind === 'home' ? 'home' : destination.kind === 'seasonal' ? `seasonal:${destination.seasonalId}` : `feature:${destination.moduleId}`,
  isSameJourneyDestination: (left, right) => helpers.getJourneyDestinationKey(left) === helpers.getJourneyDestinationKey(right),
  getJourneyTransitionDirection: (command) => {
    if (command.kind === 'push') return 'forward';
    if (command.kind === 'pop' || command.kind === 'popToHome') return 'back';
    return 'none';
  },
};
const resolver = (destination) => destination.kind === 'home'
  || (destination.kind === 'seasonal' && ['tet', 'mid-autumn'].includes(destination.seasonalId))
  || (destination.kind === 'feature' && ['stocktake', 'stocktake-import'].includes(destination.moduleId));
vm.runInNewContext(compiled, {
  module,
  exports: module.exports,
  require: (id) => {
    if (id === './journey.types') return helpers;
    if (id === './journeyPageRegistry') return { isJourneyDestinationResolvable: resolver };
    throw new Error(`Unexpected module import: ${id}`);
  },
});

const { JourneyController } = module.exports;
const home = { kind: 'home' };
const stocktake = { kind: 'feature', moduleId: 'stocktake' };
const stocktakeImport = { kind: 'feature', moduleId: 'stocktake-import' };
const tet = { kind: 'seasonal', seasonalId: 'tet' };
const midAutumn = { kind: 'seasonal', seasonalId: 'mid-autumn' };
const unavailable = { kind: 'feature', moduleId: 'not-registered' };

async function settleWithHost(controller, command) {
  const unsubscribe = controller.subscribe(() => {
    const transition = controller.getSnapshot().transition;
    if (transition?.phase === 'preparing') controller.markTransitionReady(transition.id);
    else if (transition?.phase === 'transitioning') controller.completeTransition(transition.id);
  });
  const accepted = await controller.dispatch(command);
  unsubscribe();
  return accepted;
}

async function waitForTransition(controller) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const transition = controller.getSnapshot().transition;
    if (transition) return transition;
    await new Promise((resolve) => setImmediate(resolve));
  }
  throw new Error('Journey transition was not created.');
}

const controller = new JourneyController();
controller.setActivePageInstance('home-instance');
assert.equal(controller.getSnapshot().stack.length, 1);
assert.equal(controller.getSnapshot().stack[0].destination.kind, 'home');
assert.equal(controller.getSnapshot().transition, null);

const homeContext = { activeSection: 'modules', searchQuery: 'milk', scrollY: 420, returnFocusKey: 'module-stocktake' };
assert.equal(await settleWithHost(controller, { kind: 'push', destination: stocktake, homeReturnContext: homeContext }), true);
assert.equal(controller.getSnapshot().stack.length, 2);
assert.equal(controller.getSnapshot().direction, 'forward');
assert.equal(controller.getSnapshot().stack[0].homeReturnContext.searchQuery, 'milk');
assert.equal(controller.getSnapshot().transition, null);
assert.equal(await controller.dispatch({ kind: 'push', destination: stocktake }), false, 'duplicate current Page must not be pushed');
assert.equal(await controller.dispatch({ kind: 'push', destination: unavailable }), false, 'unregistered Page must fail closed');

assert.equal(await settleWithHost(controller, { kind: 'pop' }), true);
assert.equal(controller.getSnapshot().stack.length, 1);
assert.equal(controller.getSnapshot().direction, 'back');
assert.equal(controller.getSnapshot().stack[0].homeReturnContext.returnFocusKey, 'module-stocktake');
assert.equal(await settleWithHost(controller, { kind: 'push', destination: tet }), true, 'a Seasonal Page must use the existing Journey stack');
assert.equal(controller.getSnapshot().stack.at(-1).destination.seasonalId, 'tet');
assert.equal(controller.getSnapshot().direction, 'forward');
assert.equal(await controller.dispatch({ kind: 'push', destination: tet }), false, 'the active Seasonal Page must not be duplicated');
assert.equal(await settleWithHost(controller, { kind: 'popToHome' }), true, 'Seasonal Page returns through the shared Home stack');
assert.equal(controller.getSnapshot().stack.length, 1);
assert.equal(await settleWithHost(controller, { kind: 'push', destination: midAutumn }), true, 'the second Seasonal Page has a distinct destination identity');
assert.equal(controller.getSnapshot().stack.at(-1).destination.seasonalId, 'mid-autumn');
assert.notEqual(helpers.getJourneyDestinationKey(tet), helpers.getJourneyDestinationKey(midAutumn));
assert.equal(await settleWithHost(controller, { kind: 'popToHome' }), true);
assert.equal(await controller.dispatch({ kind: 'pop' }), false, 'root Home cannot be popped');

assert.equal(await settleWithHost(controller, { kind: 'replace', destination: stocktake }), true);
assert.equal(controller.getSnapshot().stack.length, 1);
assert.equal(controller.getSnapshot().direction, 'none');
assert.equal(controller.getSnapshot().stack[0].destination.moduleId, 'stocktake');

let releaseCount = 0;
const activeIdentity = () => ({
  destinationKey: 'feature:stocktake',
  instanceId: controller.getSnapshot().activePageInstanceId,
});
const stayGuard = { evaluate: () => ({ status: 'block', reason: 'dirty', resolution: 'stay' }) };
const removeStayGuard = controller.registerExitGuard('stocktake', stayGuard, activeIdentity());
assert.equal(await controller.dispatch({ kind: 'replace', destination: home }), false);
assert.equal(controller.getSnapshot().stack[0].destination.moduleId, 'stocktake');
assert.equal(controller.getSnapshot().isNavigating, false);
removeStayGuard();

let evaluations = 0;
const waitGuard = {
  evaluate: () => (++evaluations === 1
    ? { status: 'block', reason: 'saving', resolution: 'wait' }
    : { status: 'allow' }),
  waitForSafeExit: async () => { releaseCount += 1; },
};
const removeWaitGuard = controller.registerExitGuard('stocktake-wait', waitGuard, activeIdentity());
assert.equal(await settleWithHost(controller, { kind: 'replace', destination: home }), true);
assert.equal(evaluations, 2, 'wait must re-evaluate the guard after the operation settles');
assert.equal(releaseCount, 1);
removeWaitGuard();

assert.equal(await settleWithHost(controller, { kind: 'push', destination: stocktake }), true);
const stayGuardAfterWait = { evaluate: () => ({ status: 'block', reason: 'user must remain on this Page', resolution: 'stay' }) };
const removeStayGuardAfterWait = controller.registerExitGuard('stay-after-wait', stayGuardAfterWait, activeIdentity());
assert.equal(await controller.dispatch({ kind: 'pop' }), false, 'stay must keep the source Page active');
removeStayGuardAfterWait();

const confirmedGuard = { evaluate: async () => ({ status: 'allow' }) };
const removeConfirmedGuard = controller.registerExitGuard('confirm-accepted', confirmedGuard, activeIdentity());
assert.equal(await settleWithHost(controller, { kind: 'pop' }), true, 'feature-owned confirmation may authorize exit');
removeConfirmedGuard();

// First-class System confirmation suspends the original command without committing or creating a second transaction.
const confirmationController = new JourneyController();
confirmationController.setActivePageInstance('confirmation-source');
const confirmationGuard = {
  evaluate: () => ({
    status: 'confirm',
    title: 'Discard changes?',
    message: 'Unsaved work will be lost.',
    confirmLabel: 'Discard',
    cancelLabel: 'Stay',
  }),
};
const removeConfirmationGuard = confirmationController.registerExitGuard('confirmation', confirmationGuard, {
  destinationKey: 'home',
  instanceId: 'confirmation-source',
});
assert.equal(await confirmationController.dispatch({ kind: 'push', destination: stocktake }), true);
const pendingConfirmation = confirmationController.getSnapshot().exitConfirmation;
assert.ok(pendingConfirmation);
assert.equal(confirmationController.getSnapshot().stack.length, 1, 'confirmation must not commit the target stack');
assert.equal(confirmationController.getSnapshot().transition, null, 'confirmation must not start Page motion');
assert.equal(confirmationController.getSnapshot().isNavigating, true);
assert.equal(await confirmationController.dispatch({ kind: 'push', destination: stocktakeImport }), false,
  'repeated navigation is rejected while confirmation is open');
const confirmationTransactionId = pendingConfirmation.id;
const confirmHost = confirmationController.subscribe(() => {
  const current = confirmationController.getSnapshot().transition;
  if (current?.phase === 'preparing') confirmationController.markTransitionReady(current.id);
  else if (current?.phase === 'transitioning') confirmationController.completeTransition(current.id);
});
assert.equal(confirmationController.resolveExitConfirmation(confirmationTransactionId, true), true);
confirmHost();
assert.equal(confirmationController.getSnapshot().stack.length, 2);
assert.equal(confirmationController.getSnapshot().lastTransition.id, confirmationTransactionId,
  'Confirm must resume the original navigation transaction ID');
assert.equal(confirmationController.getSnapshot().exitConfirmation, null);
assert.equal(confirmationController.getSnapshot().isNavigating, false);
removeConfirmationGuard();

// Clean ALLOW path publishes no intermediate navigating/loading snapshot before the Page transition is accepted.
const fastPathController = new JourneyController();
fastPathController.setActivePageInstance('fast-path-source');
fastPathController.registerExitGuard('fast-allow', { evaluate: () => ({ status: 'allow' }) }, {
  destinationKey: 'home',
  instanceId: 'fast-path-source',
});
const fastPathSnapshots = [];
const unsubscribeFastPath = fastPathController.subscribe(() => fastPathSnapshots.push(fastPathController.getSnapshot()));
assert.equal(await fastPathController.dispatch({ kind: 'push', destination: stocktake }), true);
unsubscribeFastPath();
assert.equal(fastPathSnapshots.length, 1, 'ALLOW must not publish a preliminary loading snapshot');
assert.equal(fastPathSnapshots[0].exitConfirmation, null);
assert.equal(fastPathSnapshots[0].transition.phase, 'preparing');

// Stay cancels the original command and leaves the committed Page and instance untouched.
const stayConfirmationController = new JourneyController();
stayConfirmationController.setActivePageInstance('stay-source');
const removeStayConfirmation = stayConfirmationController.registerExitGuard('stay-confirm', confirmationGuard, {
  destinationKey: 'home',
  instanceId: 'stay-source',
});
assert.equal(await stayConfirmationController.dispatch({ kind: 'push', destination: stocktake }), true);
const stayConfirmationId = stayConfirmationController.getSnapshot().exitConfirmation.id;
assert.equal(stayConfirmationController.resolveExitConfirmation(stayConfirmationId, false), true);
assert.equal(stayConfirmationController.getSnapshot().stack.length, 1);
assert.equal(stayConfirmationController.getSnapshot().activePageInstanceId, 'stay-source');
assert.equal(stayConfirmationController.getSnapshot().transition, null);
assert.equal(stayConfirmationController.getSnapshot().isNavigating, false);
removeStayConfirmation();

// App-owned external exit uses the same Guard contract but never adds a fake Login destination.
const externalController = new JourneyController();
externalController.setActivePageInstance('external-home');
const removeExternalGuard = externalController.registerExitGuard('home-exit', confirmationGuard, {
  destinationKey: 'home',
  instanceId: 'external-home',
});
let externalExitCount = 0;
assert.equal(await externalController.requestExternalExit(() => { externalExitCount += 1; }), true);
const externalConfirmationId = externalController.getSnapshot().exitConfirmation.id;
assert.equal(externalExitCount, 0, 'external action must wait for explicit confirmation');
assert.equal(externalController.resolveExitConfirmation(externalConfirmationId, true), true);
assert.equal(externalExitCount, 1, 'external action executes exactly once after confirmation');
assert.equal(await externalController.requestExternalExit(() => { externalExitCount += 1; }), false,
  'duplicate external exit is rejected after the first request is accepted');
assert.equal(externalExitCount, 1);
assert.equal(externalController.getSnapshot().stack.length, 1);
assert.equal(externalController.getSnapshot().transition, null);
removeExternalGuard();

const immediateExternalController = new JourneyController();
immediateExternalController.setActivePageInstance('external-home-clean');
let immediateExternalExitCount = 0;
assert.equal(await immediateExternalController.requestExternalExit(() => { immediateExternalExitCount += 1; }), true);
assert.equal(immediateExternalExitCount, 1, 'external exit with no guard proceeds without a confirmation surface');
assert.equal(await immediateExternalController.requestExternalExit(() => { immediateExternalExitCount += 1; }), false);
assert.equal(immediateExternalExitCount, 1);
assert.equal(immediateExternalController.getSnapshot().exitConfirmation, null);

// Incoming Page guard registration is staged and becomes authoritative only after host commit.
assert.equal(await settleWithHost(controller, { kind: 'push', destination: stocktake }), true);
const sameIdentity = activeIdentity();
const oldGuard = { evaluate: () => ({ status: 'allow' }) };
const newGuard = { evaluate: () => ({ status: 'block', reason: 'new owner', resolution: 'stay' }) };
const removeOld = controller.registerExitGuard('owner', oldGuard, sameIdentity);
const removeNew = controller.registerExitGuard('owner', newGuard, sameIdentity);
removeOld();
assert.equal(await controller.dispatch({ kind: 'pop' }), false, 'stale cleanup must not unregister a newer owner guard');
removeNew();

const outgoingId = controller.getSnapshot().activePageInstanceId;
const sourceAllowGuard = { evaluate: () => ({ status: 'allow' }) };
const targetBlockGuard = { evaluate: () => ({ status: 'block', reason: 'target page guard', resolution: 'stay' }) };
const removeSourceGuard = controller.registerExitGuard('source-stocktake', sourceAllowGuard, {
  destinationKey: 'feature:stocktake',
  instanceId: outgoingId,
});
let stagedIdentity = null;
const stageIncomingGuard = controller.subscribe(() => {
  const transition = controller.getSnapshot().transition;
  if (!transition || transition.targetKey !== 'feature:stocktake-import' || stagedIdentity) return;
  stagedIdentity = {
    destinationKey: transition.targetKey,
    instanceId: transition.targetPageInstanceId,
  };
  controller.registerExitGuard('incoming-import', targetBlockGuard, stagedIdentity);
});
assert.equal(await settleWithHost(controller, { kind: 'push', destination: stocktakeImport }), true,
  'the outgoing guard remains authoritative while the incoming guard is staged');
stageIncomingGuard();
assert.ok(stagedIdentity);
assert.equal(controller.getSnapshot().activePageInstanceId, stagedIdentity.instanceId);
assert.equal(await controller.dispatch({ kind: 'pop' }), false,
  'the incoming guard becomes authoritative only after transition commit');
removeSourceGuard();

// Guard exceptions and bounded wait exhaustion fail closed and always release navigation lock.
const failingController = new JourneyController();
failingController.setActivePageInstance('failing-source');
failingController.registerExitGuard('rejecting', { evaluate: async () => { throw new Error('guard failed'); } }, {
  destinationKey: 'home', instanceId: 'failing-source',
});
assert.equal(await failingController.dispatch({ kind: 'push', destination: stocktake }), false);
assert.equal(failingController.getSnapshot().stack.length, 1);
assert.equal(failingController.getSnapshot().isNavigating, false);

const exhaustedController = new JourneyController();
exhaustedController.setActivePageInstance('wait-source');
let waitAttempts = 0;
exhaustedController.registerExitGuard('never-ready', {
  evaluate: () => { waitAttempts += 1; return { status: 'block', reason: 'busy', resolution: 'wait' }; },
  waitForSafeExit: async () => {},
}, { destinationKey: 'home', instanceId: 'wait-source' });
assert.equal(await exhaustedController.dispatch({ kind: 'push', destination: stocktake }), false);
assert.equal(waitAttempts, 8);
assert.equal(exhaustedController.getSnapshot().isNavigating, false);

// The committed stack stays on the source until the host marks the target ready and completes.
const transactionController = new JourneyController();
transactionController.setActivePageInstance('source-home');
assert.equal(await transactionController.dispatch({ kind: 'push', destination: stocktake }), true);
const transaction = transactionController.getSnapshot().transition;
assert.ok(transaction);
assert.equal(transaction.phase, 'preparing');
assert.equal(transactionController.getSnapshot().stack.length, 1);
assert.equal(transactionController.getSnapshot().isNavigating, true);
assert.equal(await transactionController.dispatch({ kind: 'push', destination: stocktakeImport }), false,
  'a second navigation is rejected while a transaction is active');
assert.equal(transactionController.markTransitionReady('stale-id'), false);
assert.equal(transactionController.completeTransition('stale-id'), false);
assert.equal(transactionController.markTransitionReady(transaction.id), true);
assert.equal(transactionController.getSnapshot().transition.phase, 'transitioning');
assert.equal(transactionController.getSnapshot().stack.length, 1, 'preparation and animation must not commit early');
assert.equal(transactionController.completeTransition(transaction.id), true);
assert.equal(transactionController.completeTransition(transaction.id), false, 'duplicate completion is ignored');
assert.equal(transactionController.getSnapshot().stack.length, 2);
assert.equal(transactionController.getSnapshot().isNavigating, false);
assert.equal(transactionController.getSnapshot().activePageInstanceId, transaction.targetPageInstanceId);
assert.equal(transactionController.getSnapshot().activePageInstanceId, transaction.targetPageInstanceId);
assert.deepEqual({ ...transactionController.getSnapshot().lastTransition }, { id: transaction.id, status: 'completed' });

// Abort leaves the old destination and releases the navigation lock.
assert.equal(await transactionController.dispatch({ kind: 'pop' }), true);
const aborted = transactionController.getSnapshot().transition;
assert.ok(aborted);
assert.equal(transactionController.abortTransition(aborted.id), true);
assert.equal(transactionController.abortTransition(aborted.id), false, 'duplicate abort is ignored');
assert.equal(transactionController.getSnapshot().stack.length, 2);
assert.equal(transactionController.getSnapshot().isNavigating, false);
assert.equal(transactionController.getSnapshot().transition, null);
assert.deepEqual({ ...transactionController.getSnapshot().lastTransition }, { id: aborted.id, status: 'aborted' });

console.log('JRN-05C JourneyController lifecycle tests passed: staged guards, guard safety, host prepare/complete/abort, stale acknowledgements, stack commit and navigation lock recovery.');
