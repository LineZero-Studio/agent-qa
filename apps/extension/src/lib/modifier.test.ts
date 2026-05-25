import { describe, expect, it } from 'vitest';
import { isModifierKey, modifierLabel } from './modifier';

describe('modifier helpers', () => {
  it('validates supported modifiers', () => {
    expect(isModifierKey('Alt')).toBe(true);
    expect(isModifierKey('Escape')).toBe(false);
  });

  it('labels Meta clearly', () => {
    expect(modifierLabel('Meta')).toBe('Command/Meta');
  });
});
