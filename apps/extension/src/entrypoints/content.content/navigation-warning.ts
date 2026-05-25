import { isModifierPressed, type ModifierKey } from '../../lib/modifier';

export function shouldSkipNavigationClickWarning(
  event: Event,
  activeModifier: ModifierKey | null,
  isReanchoring: boolean,
) {
  if (event.defaultPrevented) return true;
  if (isReanchoring) return true;
  if (event instanceof MouseEvent && activeModifier && isModifierPressed(event, activeModifier)) return true;

  return false;
}
