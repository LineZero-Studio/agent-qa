import type { BackgroundMessage } from '../lib/messages';
import { savePendingLoad } from '../lib/storage';

const CONTENT_SCRIPT_FILE = '/content-scripts/content.js';

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(() => {
    browser.sidePanel?.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {
      // The sidePanel API is Chrome-only; WXT may run this in other browser targets later.
    });
  });

  browser.runtime.onMessage.addListener((message: BackgroundMessage) => {
    if (message.type === 'QA_SETUP_CONTENT_SCRIPT') {
      return setupContentScript(message.tabId);
    }

    if (message.type === 'QA_SAVE_PENDING_LOAD') {
      return savePendingLoad(message.tabId, message.token);
    }

    if (message.type === 'QA_SEED_ACTIVE_TAB_LOAD') {
      return seedActiveTabLoad(message.token);
    }

    return undefined;
  });
});

async function setupContentScript(tabId: number) {
  await browser.scripting.executeScript({
    target: { tabId },
    files: [CONTENT_SCRIPT_FILE],
  });

  return { ok: true };
}

async function seedActiveTabLoad(token: string) {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return { ok: false, reason: 'No active tab' };

  await savePendingLoad(tab.id, token);
  await browser.sidePanel?.open({ tabId: tab.id }).catch(() => undefined);

  return { ok: true, tabId: tab.id };
}
