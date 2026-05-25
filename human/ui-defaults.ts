export const humanUiDefaults = {
  editor: {
    minWidthPx: 280,
    maxWidthPx: 480,
    maxViewportWidthRatio: 0.9,
    minHeightPx: 140,
    maxHeightPx: 360,
    maxViewportHeightRatio: 0.6,
  },
  pin: {
    sizePx: 24,
    hitboxPx: 40,
    defaultOffsetPx: 8,
  },
  overlay: {
    zIndex: 2147483000,
  },
  motion: {
    bubbleOpenMs: 140,
    focusPulseMs: 650,
  },
  storage: {
    draftDebounceMs: 500,
    pendingLoadTtlMs: 5 * 60 * 1000,
  },
} as const;

export function validateHumanUiDefaults() {
  const { editor, pin, overlay, motion, storage } = humanUiDefaults;

  if (editor.minWidthPx <= 0 || editor.maxWidthPx < editor.minWidthPx) {
    throw new Error('Invalid humanUiDefaults.editor width values');
  }

  if (editor.minHeightPx <= 0 || editor.maxHeightPx < editor.minHeightPx) {
    throw new Error('Invalid humanUiDefaults.editor height values');
  }

  if (editor.maxViewportWidthRatio <= 0 || editor.maxViewportWidthRatio > 1) {
    throw new Error('Invalid humanUiDefaults.editor.maxViewportWidthRatio');
  }

  if (editor.maxViewportHeightRatio <= 0 || editor.maxViewportHeightRatio > 1) {
    throw new Error('Invalid humanUiDefaults.editor.maxViewportHeightRatio');
  }

  if (pin.sizePx <= 0 || pin.hitboxPx < pin.sizePx) {
    throw new Error('Invalid humanUiDefaults.pin values');
  }

  if (overlay.zIndex <= 0) {
    throw new Error('Invalid humanUiDefaults.overlay.zIndex');
  }

  if (motion.bubbleOpenMs < 0 || motion.focusPulseMs < 0) {
    throw new Error('Invalid humanUiDefaults.motion values');
  }

  if (storage.draftDebounceMs < 0 || storage.pendingLoadTtlMs <= 0) {
    throw new Error('Invalid humanUiDefaults.storage values');
  }
}
