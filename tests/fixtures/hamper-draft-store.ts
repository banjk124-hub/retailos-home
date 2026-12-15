import {
  activateHamperWorkingDraft,
  createHamperWorkingDraft,
  deleteHamperWorkingDraft,
  getActiveHamperWorkingDraft,
  listHamperWorkingDrafts,
  saveHamperWorkingDraft,
} from '../../src/features/seasonal/hamper/hamperDraftStore';

(window as any).__hamperDraftStore = {
  list: listHamperWorkingDrafts,
  create: createHamperWorkingDraft,
  save: saveHamperWorkingDraft,
  activate: activateHamperWorkingDraft,
  remove: deleteHamperWorkingDraft,
  getActive: getActiveHamperWorkingDraft,
};

document.querySelector('#ready')!.textContent = 'ready';
