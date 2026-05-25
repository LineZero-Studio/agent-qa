import type { ModifierKey } from './modifier';
import type { AnchorData, NoteContext, PinPlacement, PinnedNote } from '@agent-qa/core';

export const ACTIVE_TAB_PORT = 'agent-qa-active-tab';

export type SetupContentScriptMessage = {
  type: 'QA_SETUP_CONTENT_SCRIPT';
  tabId: number;
};

export type SavePendingLoadMessage = {
  type: 'QA_SAVE_PENDING_LOAD';
  token: string;
  tabId: number;
};

export type SeedActiveTabLoadMessage = {
  type: 'QA_SEED_ACTIVE_TAB_LOAD';
  token: string;
};

export type BackgroundMessage = SetupContentScriptMessage | SavePendingLoadMessage | SeedActiveTabLoadMessage;

export type ActiveTabMessage =
  | { type: 'QA_COLLECTION_STARTED'; collectionId: string; pageUrl: string; modifier: ModifierKey | null }
  | { type: 'QA_COLLECTION_ACTIVITY_CHANGED'; hasActiveCollection: boolean; canSave: boolean }
  | { type: 'QA_MODIFIER_CHANGED'; modifier: ModifierKey | null }
  | { type: 'QA_RENDER_PINNED_NOTES'; notes: PinnedNote[] }
  | { type: 'QA_REANCHOR_COMMENT'; commentId: string }
  | { type: 'QA_CLEAR_OVERLAY' }
  | { type: 'QA_FOCUS_COMMENT'; commentId: string };

export type ContentScriptMessage =
  | { type: 'QA_CONTENT_READY'; url: string; title: string; context?: NoteContext }
  | { type: 'QA_PIN_SELECTED'; commentId: string }
  | { type: 'QA_COMMENT_SAVED'; anchor: AnchorData; body: string; selectorPreview: string; context?: NoteContext }
  | { type: 'QA_COMMENT_UPDATED'; commentId: string; body: string }
  | { type: 'QA_COMMENT_DELETED'; commentId: string }
  | { type: 'QA_COMMENT_REANCHORED'; commentId: string; anchor: AnchorData; selectorPreview: string; context?: NoteContext }
  | { type: 'QA_PIN_MOVED'; commentId: string; pinPlacement: PinPlacement }
  | { type: 'QA_COMMENTS_MEASURED'; orderedCommentIds: string[]; unmatchedCommentIds: string[] };
