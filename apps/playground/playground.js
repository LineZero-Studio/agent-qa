const stateKey = 'agentQaPlayground:staleTargetRemoved';
const slot = document.getElementById('stale-slot');
const domState = document.getElementById('dom-state');
const removeButton = document.getElementById('remove-target');
const restoreButton = document.getElementById('restore-target');

function renderStaleSlot() {
  const removed = localStorage.getItem(stateKey) === 'true';
  if (!slot || !domState) return;

  slot.replaceChildren();
  domState.textContent = removed ? 'Target removed' : 'Stable';

  if (removed) {
    const replacement = document.createElement('button');
    replacement.id = 'replacement-target';
    replacement.type = 'button';
    replacement.dataset.qa = 'replacement-target';
    replacement.textContent = 'Replacement re-anchor target';
    slot.append(replacement);
    return;
  }

  const target = document.createElement('button');
  target.id = 'stale-target';
  target.type = 'button';
  target.dataset.qa = 'stale-target';
  target.textContent = 'Original stale target';
  slot.append(target);
}

removeButton?.addEventListener('click', () => {
  localStorage.setItem(stateKey, 'true');
  renderStaleSlot();
});

restoreButton?.addEventListener('click', () => {
  localStorage.removeItem(stateKey);
  renderStaleSlot();
});

renderStaleSlot();
