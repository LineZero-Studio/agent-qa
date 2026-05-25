import { describe, expect, it, vi } from 'vitest';
import { createPageNoteContext, createPinnedNoteContext } from './note-context';

describe('note context helpers', () => {
  it('captures page viewport context', () => {
    const context = createPageNoteContext({
      innerWidth: 1440,
      innerHeight: 900,
      devicePixelRatio: 2,
    } as Window);

    expect(context.viewport).toEqual({ width: 1440, height: 900 });
    expect(context.devicePixelRatio).toBe(2);
    expect(context.capturedAt).toEqual(expect.any(String));
    expect(context.element).toBeUndefined();
  });

  it('captures pinned element bounds and text', () => {
    document.body.innerHTML = '<button>  Save   changes  </button>';
    const button = document.querySelector('button')!;
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({
      x: 12,
      y: 34,
      width: 120,
      height: 40,
      top: 34,
      right: 132,
      bottom: 74,
      left: 12,
      toJSON: () => ({}),
    } as DOMRect);

    const context = createPinnedNoteContext(button, {
      innerWidth: 1280,
      innerHeight: 720,
      devicePixelRatio: 1,
    } as Window);

    expect(context.viewport).toEqual({ width: 1280, height: 720 });
    expect(context.element?.bounds).toEqual({ x: 12, y: 34, width: 120, height: 40 });
    expect(context.element?.textSnapshot).toBe('Save changes');
  });
});
