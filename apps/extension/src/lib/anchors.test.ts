import { describe, expect, it } from 'vitest';
import { createAnchorData, isSameAnchor, matchAnchor } from './anchors';

describe('anchor helpers', () => {
  it('creates and matches a unique selector anchor', () => {
    document.body.innerHTML = '<main><button id="submit">Submit form</button></main>';
    const button = document.querySelector('button')!;
    const anchor = createAnchorData(button);
    const match = matchAnchor(anchor);

    expect(anchor.selector).toBe('button#submit');
    expect(match.status).toBe('matched');
    if (match.status === 'matched') {
      expect(match.element).toBe(button);
      expect(match.strategy).toBe('selector');
    }
  });

  it('falls back to DOM path when the selector no longer matches', () => {
    document.body.innerHTML = '<main><section><button class="cta">Book</button></section></main>';
    const button = document.querySelector('button')!;
    const anchor = createAnchorData(button);

    anchor.selector = 'button.missing';
    const match = matchAnchor(anchor);

    expect(match.status).toBe('matched');
    if (match.status === 'matched') {
      expect(match.element).toBe(button);
      expect(match.strategy).toBe('dom-path');
    }
  });

  it('marks removed elements as unmatched instead of guessing', () => {
    document.body.innerHTML = '<main><button id="submit">Submit form</button></main>';
    const anchor = createAnchorData(document.querySelector('button')!);

    document.body.innerHTML = '<main><button id="other">Submit form</button></main>';
    const match = matchAnchor(anchor);

    expect(match.status).toBe('unmatched');
  });

  it('uses stable attributes when selector and path fail', () => {
    document.body.innerHTML = '<main><button aria-label="Save page">Save</button></main>';
    const anchor = createAnchorData(document.querySelector('button')!);

    anchor.selector = 'button.missing';
    anchor.domPath = [99];
    document.body.innerHTML = '<main><div></div><button aria-label="Save page">Save</button></main>';

    const match = matchAnchor(anchor);

    expect(match.status).toBe('matched');
    if (match.status === 'matched') {
      expect(match.strategy).toBe('attributes');
      expect(match.element.getAttribute('aria-label')).toBe('Save page');
    }
  });

  it('compares anchor identity for one-comment-per-element enforcement', () => {
    document.body.innerHTML = '<main><button id="submit">Submit</button></main>';
    const left = createAnchorData(document.querySelector('button')!);
    const right = createAnchorData(document.querySelector('button')!);

    expect(isSameAnchor(left, right)).toBe(true);
  });
});
