/// <reference types="node" />

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import sidePanelSource from './SidePanelApp.tsx?raw';

const styles = readFileSync(join(process.cwd(), 'src/entrypoints/sidepanel/styles.css'), 'utf8');

describe('side panel layout regressions', () => {
  it('stacks action buttons without wrapping their labels', () => {
    expect(styles).toMatch(/\.actions\s*{[^}]*grid-template-columns:\s*1fr;/s);
    expect(styles).toMatch(/\.button,\s*\.comment-delete,\s*\.menu__item\s*{[^}]*white-space:\s*nowrap;/s);
  });

  it('lets comments fill remaining space while only the list body scrolls', () => {
    expect(sidePanelSource).toContain('className="comments__body"');
    expect(styles).toMatch(/\.comments\s*{[^}]*flex:\s*1 1 auto;[^}]*overflow:\s*hidden;/s);
    expect(styles).toMatch(/\.comments__body\s*{[^}]*flex:\s*1 1 auto;[^}]*overflow:\s*auto;/s);
  });

  it('resends pinned notes after content script reconnects', () => {
    expect(sidePanelSource).toContain("message.type === 'QA_CONTENT_READY'");
    expect(sidePanelSource).toContain('postCollectionState(port, draftRef.current)');
    expect(sidePanelSource).toContain('browser.tabs.onUpdated.addListener(onTabUpdated)');
    expect(sidePanelSource).toContain("port.postMessage({ type: 'QA_RENDER_PINNED_NOTES'");
  });
});
