export const modifierKeys = ['Alt', 'Shift', 'Control', 'Meta'] as const;

export type ModifierKey = (typeof modifierKeys)[number];

export function isModifierKey(value: unknown): value is ModifierKey {
  return typeof value === 'string' && modifierKeys.includes(value as ModifierKey);
}

export function isModifierPressed(event: MouseEvent | KeyboardEvent, modifier: ModifierKey) {
  switch (modifier) {
    case 'Alt':
      return event.altKey;
    case 'Shift':
      return event.shiftKey;
    case 'Control':
      return event.ctrlKey;
    case 'Meta':
      return event.metaKey;
  }
}

export function modifierLabel(modifier: ModifierKey) {
  return modifier === 'Meta' ? 'Command/Meta' : modifier;
}
