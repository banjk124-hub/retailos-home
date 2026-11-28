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
  getJourneyDestinationKey: (destination) => destination.kind === 'home' ? 'home' : `feature:${destination.moduleId}`,
  isSameJourneyDestination: (left, right) => helpers.getJourneyDestinationKey(left) === helpers.getJourneyDestinationKey(right),
  getJourneyTransitionDirection: (command) => {
    if (command.kind === 'push') return 'forward';
    if (command.kind === 'pop' || command.kind === 'popToHome') return 'back';
    return 'none';
  },
};
const resolver = (destination) => destination.kind === 'home'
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
const confirmGuard = { evaluate: () => ({ status: 'block', reason: 'confirmation required', resolution: 'confirm' }) };
const removeConfirmGuard = controller.registerExitGuard('confirm', confirmGuard, activeIdentity());
assert.equal(await controller.dispatch({ kind: 'pop' }), false, 'unconfirmed exit must remain blocked');
removeConfirmGuard();

const confirmedGuard = { evaluate: async () => ({ status: 'allow' }) };
const removeConfirmedGuard = controller.registerExitGuard('confirm-accepted', confirmedGuard, activeIdentity());
assert.equal(await settleWithHost(controller, { kind: 'pop' }), true, 'feature-owned confirmation may authorize exit');
removeConfirmedGuard();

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
