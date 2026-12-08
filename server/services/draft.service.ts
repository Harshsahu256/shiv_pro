/**
 * Draft Board Service
 * Manages active unsaved session, digit board states, and quick entry messages.
 */
import { config } from '../config/env.js';
import { readJsonFile, writeJsonFile } from '../config/database.js';
import { DraftState, createDefaultDraftState } from '../models/draft.model.js';

export class DraftService {
  /**
   * Get the current active draft board state
   */
  static getDraft(): DraftState {
    const defaultState = createDefaultDraftState();
    const draft = readJsonFile<DraftState>(config.draftFile, defaultState);
    if (!draft || !Array.isArray(draft.digits) || draft.digits.length !== 10) {
      return defaultState;
    }
    return draft;
  }

  /**
   * Save or update the active draft board state
   */
  static saveDraft(partialState: Partial<DraftState>): DraftState {
    const current = this.getDraft();
    const updated: DraftState = {
      ...current,
      ...partialState,
      updatedAt: Date.now(),
    };
    writeJsonFile(config.draftFile, updated);
    return updated;
  }

  /**
   * Reset draft board to fresh clean state
   */
  static resetDraft(): DraftState {
    const emptyState = createDefaultDraftState();
    writeJsonFile(config.draftFile, emptyState);
    return emptyState;
  }
}
