import { ANCHOR_TEXT_SNAPSHOT_MAX_LENGTH, type NoteContext } from '@agent-qa/core';

export function createPageNoteContext(windowRef: Window = window): NoteContext {
  return {
    capturedAt: new Date().toISOString(),
    viewport: {
      width: Math.max(1, Math.round(windowRef.innerWidth)),
      height: Math.max(1, Math.round(windowRef.innerHeight)),
    },
    devicePixelRatio: windowRef.devicePixelRatio || 1,
  };
}

export function createPinnedNoteContext(element: Element, windowRef: Window = window): NoteContext {
  const rect = element.getBoundingClientRect();
  const textSnapshot = normalizeText(element.textContent).slice(0, ANCHOR_TEXT_SNAPSHOT_MAX_LENGTH) || undefined;

  return {
    ...createPageNoteContext(windowRef),
    element: {
      bounds: {
        x: rect.x,
        y: rect.y,
        width: Math.max(0, rect.width),
        height: Math.max(0, rect.height),
      },
      ...(textSnapshot ? { textSnapshot } : {}),
    },
  };
}

function normalizeText(value: string | null | undefined) {
  return value?.replace(/\s+/g, ' ').trim() ?? '';
}
