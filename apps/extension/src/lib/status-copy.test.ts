import { describe, expect, it } from 'vitest';
import contentSource from '../entrypoints/content.content/index.ts?raw';
import sidePanelSource from '../entrypoints/sidepanel/SidePanelApp.tsx?raw';

describe('status copy regressions', () => {
  it('uses generic designer-friendly copy after saving comments', () => {
    expect(contentSource).toContain('humanCopy.comments.savedStatus');
    expect(sidePanelSource).toContain('humanCopy.comments.savedStatus');
    expect(contentSource).not.toContain('Saved comment for ${selectorPreview}');
    expect(sidePanelSource).not.toContain('Saved comment for ${message.selectorPreview}');
  });
});
