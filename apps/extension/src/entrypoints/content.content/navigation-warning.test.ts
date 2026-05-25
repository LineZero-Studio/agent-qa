import { describe, expect, it } from 'vitest';
import { shouldSkipNavigationClickWarning } from './navigation-warning';

describe('navigation warning click guard', () => {
  it('skips warnings for annotation modifier clicks', () => {
    const event = new MouseEvent('click', { altKey: true });

    expect(shouldSkipNavigationClickWarning(event, 'Alt', false)).toBe(true);
  });

  it('does not skip normal navigation clicks', () => {
    const event = new MouseEvent('click');

    expect(shouldSkipNavigationClickWarning(event, 'Alt', false)).toBe(false);
  });

  it('does not skip clicks with the wrong modifier', () => {
    const event = new MouseEvent('click', { altKey: true });

    expect(shouldSkipNavigationClickWarning(event, 'Shift', false)).toBe(false);
  });

  it('skips warnings while re-anchoring', () => {
    const event = new MouseEvent('click');

    expect(shouldSkipNavigationClickWarning(event, 'Alt', true)).toBe(true);
  });
});
