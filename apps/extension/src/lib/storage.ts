import type { DraftCollection } from './collection-state';
import { isModifierKey, type ModifierKey } from './modifier';

const MODIFIER_KEY = 'agentQa:modifierKey';
const DRAFT_PREFIX = 'agentQa:draft:';
const PENDING_LOAD_PREFIX = 'agentQa:pendingLoad:';

function draftKeyForUrl(url: string) {
  return `${DRAFT_PREFIX}${url}`;
}

export async function getModifierPreference() {
  const value = await browser.storage.local.get(MODIFIER_KEY);
  const modifier = value[MODIFIER_KEY];

  return isModifierKey(modifier) ? modifier : null;
}

export async function setModifierPreference(modifier: ModifierKey) {
  await browser.storage.local.set({ [MODIFIER_KEY]: modifier });
}

export async function saveDraft(collection: DraftCollection) {
  await browser.storage.local.set({ [draftKeyForUrl(collection.page.url)]: collection });
}

export async function getDraftForUrl(url: string) {
  const value = await browser.storage.local.get(draftKeyForUrl(url));
  const draft = value[draftKeyForUrl(url)];

  return draft as DraftCollection | undefined;
}

export async function discardDraftForUrl(url: string) {
  await browser.storage.local.remove(draftKeyForUrl(url));
}

export async function savePendingLoad(tabId: number, token: string) {
  await browser.storage.local.set({
    [`${PENDING_LOAD_PREFIX}${tabId}`]: {
      token,
      createdAt: Date.now(),
    },
  });
}

export async function getPendingLoad(tabId: number, ttlMs: number) {
  const key = `${PENDING_LOAD_PREFIX}${tabId}`;
  const value = await browser.storage.local.get(key);
  const pending = value[key] as { token?: string; createdAt?: number } | undefined;

  if (!pending?.token || !pending.createdAt || Date.now() - pending.createdAt > ttlMs) {
    await browser.storage.local.remove(key);
    return null;
  }

  return pending.token;
}

export async function clearPendingLoad(tabId: number) {
  await browser.storage.local.remove(`${PENDING_LOAD_PREFIX}${tabId}`);
}
