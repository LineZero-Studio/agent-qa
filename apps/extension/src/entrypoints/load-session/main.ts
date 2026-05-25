import { parseCollectionTokenInput } from '../../lib/human-api-client';

const root = document.getElementById('root');
const params = new URLSearchParams(location.search);
const tokenInput =
  params.get('token') ??
  params.get('collection') ??
  params.get('collectionToken') ??
  params.get('session') ??
  params.get('slug') ??
  '';
const token = parseToken(tokenInput);

if (root) {
  root.innerHTML = `
    <style>
      body { margin: 0; font: 14px/1.5 system-ui, sans-serif; background: #f8fafc; color: #0f172a; }
      main { max-width: 560px; margin: 15vh auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #fff; }
      code { padding: 2px 5px; border-radius: 6px; background: #eff6ff; color: #1d4ed8; }
    </style>
    <h1>Agent QA collection</h1>
    <p>This page confirms the extension link opened successfully.</p>
    <p>Collection token: <code>${token ? escapeHtml(token) : 'missing or invalid'}</code></p>
    <p id="status">${token ? 'Preparing the active tab to load this collection...' : 'Open the reviewed page, then open the Agent QA side panel and paste the collection token.'}</p>
  `;
}

if (token) {
  browser.runtime
    .sendMessage({ type: 'QA_SEED_ACTIVE_TAB_LOAD', token })
    .then((response) => {
      const status = document.getElementById('status');
      if (!status) return;
      status.textContent = response?.ok
        ? 'Open the Agent QA side panel on the reviewed page to continue.'
        : 'Open the reviewed page, then open the Agent QA side panel and paste this token.';
    })
    .catch(() => {
      const status = document.getElementById('status');
      if (status) status.textContent = 'Open the reviewed page, then open the Agent QA side panel and paste this token.';
    });
}

function parseToken(value: string) {
  try {
    return parseCollectionTokenInput(value);
  } catch {
    return null;
  }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '\'':
        return '&#39;';
      case '"':
        return '&quot;';
      default:
        return character;
    }
  });
}
