/// <reference types="node" />

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import overlaySource from './overlay.ts?raw';

const overlayCss = readFileSync(join(process.cwd(), 'src/entrypoints/content.content/overlay.css'), 'utf8');

describe('content overlay regressions', () => {
  it('keeps the comment editor hidden until it is explicitly opened', () => {
    expect(overlayCss).toMatch(/\.qa-notes-editor\[hidden\]\s*{[^}]*display:\s*none\s*!important;/s);
  });

  it('closes the comment editor after a successful save', () => {
    expect(overlaySource).toMatch(/activeEditorInput\.onSave\(body\);\s*closeEditor\(false\);/s);
  });

  it('keeps the textarea inside the editor card box', () => {
    expect(overlayCss).toMatch(/\.qa-notes-editor\s*{[^}]*box-sizing:\s*border-box;/s);
    expect(overlayCss).toMatch(/\.qa-notes-editor__textarea\s*{[^}]*box-sizing:\s*border-box;/s);
  });

  it('repositions pins when the page scrolls', () => {
    expect(overlaySource).toContain("ctx.addEventListener(document, 'scroll', schedulePinPositionUpdate, true);");
    expect(overlaySource).toMatch(/renderedPins\s*=\s*renderedPins\.filter[\s\S]*positionPin\(pin, element, placement\);/);
  });
});
