import type { AnchorData } from '@agent-qa/core';

export type AnchorMatch =
  | { status: 'matched'; element: Element; confidence: number; strategy: 'selector' | 'dom-path' | 'attributes' }
  | { status: 'unmatched'; reason: string };

const MAX_TEXT_SNAPSHOT_LENGTH = 500;
const MATCH_CONFIDENCE_THRESHOLD = 70;

export function createAnchorData(element: Element, documentRef: Document = element.ownerDocument): AnchorData {
  const selector = createSelector(element, documentRef);
  const tagName = element.tagName.toUpperCase();
  const textContent = normalizeText(element.textContent).slice(0, MAX_TEXT_SNAPSHOT_LENGTH) || undefined;
  const ariaLabel = element.getAttribute('aria-label')?.trim() || undefined;
  const href = element instanceof HTMLAnchorElement ? element.href : element.getAttribute('href')?.trim() || undefined;
  const id = element.id || undefined;
  const className = getClassName(element) || undefined;

  return withoutUndefined({
    selector,
    domPath: createDomPath(element, documentRef),
    tagName,
    id,
    className,
    ariaLabel,
    href,
    textContent,
    snapshot: withoutUndefined({
      selector,
      tagName,
      textContent,
      ariaLabel,
      id,
      className,
      href,
    }),
  });
}

export function matchAnchor(anchor: AnchorData, documentRef: Document = document): AnchorMatch {
  const selectorMatch = querySelector(anchor.selector, documentRef);
  if (selectorMatch) {
    const confidence = scoreCandidate(anchor, selectorMatch);
    if (confidence >= MATCH_CONFIDENCE_THRESHOLD) {
      return { status: 'matched', element: selectorMatch, confidence, strategy: 'selector' };
    }
  }

  const pathMatch = findByDomPath(anchor.domPath, documentRef);
  if (pathMatch) {
    const confidence = scoreCandidate(anchor, pathMatch) + 15;
    if (confidence >= MATCH_CONFIDENCE_THRESHOLD) {
      return { status: 'matched', element: pathMatch, confidence, strategy: 'dom-path' };
    }
  }

  const attributeMatch = findByAttributes(anchor, documentRef);
  if (attributeMatch) {
    return attributeMatch;
  }

  return { status: 'unmatched', reason: 'No high-confidence element match found' };
}

export function anchorIdentityKey(anchor: AnchorData) {
  if (anchor.id) return `${anchor.tagName}#${anchor.id}`;
  if (anchor.href) return `${anchor.tagName}[href=${anchor.href}]`;
  return `${anchor.tagName}:${anchor.selector}`;
}

export function isSameAnchor(left: AnchorData, right: AnchorData) {
  return anchorIdentityKey(left) === anchorIdentityKey(right);
}

function createSelector(element: Element, documentRef: Document) {
  if (element.id) {
    const selector = `${element.tagName.toLowerCase()}#${cssEscape(element.id)}`;
    if (isUniqueSelector(selector, documentRef)) return selector;
  }

  for (const attribute of ['data-testid', 'data-test', 'data-qa', 'aria-label', 'name', 'href']) {
    const value = element.getAttribute(attribute)?.trim();
    if (!value) continue;

    const selector = `${element.tagName.toLowerCase()}[${attribute}="${cssEscape(value)}"]`;
    if (isUniqueSelector(selector, documentRef)) return selector;
  }

  const segments: string[] = [];
  let current: Element | null = element;

  while (current && current !== documentRef.documentElement) {
    const segment = createSelectorSegment(current);
    segments.unshift(segment);

    const selector = segments.join(' > ');
    if (isUniqueSelector(selector, documentRef)) return selector;

    current = current.parentElement;
  }

  segments.unshift(documentRef.documentElement.tagName.toLowerCase());
  return segments.join(' > ');
}

function createSelectorSegment(element: Element) {
  const tag = element.tagName.toLowerCase();
  const className = getClassName(element).split(/\s+/).filter(Boolean).slice(0, 2);
  const classSelector = className.length ? `.${className.map(cssEscape).join('.')}` : '';
  const nth = getElementIndex(element) + 1;

  return `${tag}${classSelector}:nth-of-type(${nth})`;
}

function createDomPath(element: Element, documentRef: Document) {
  const path: number[] = [];
  let current: Element | null = element;

  while (current && current !== documentRef.documentElement) {
    path.unshift(getElementIndex(current));
    current = current.parentElement;
  }

  return path;
}

function findByDomPath(path: number[], documentRef: Document) {
  let current: Element | null = documentRef.documentElement;

  for (const index of path) {
    current = current?.children.item(index) ?? null;
    if (!current) return null;
  }

  return current;
}

function findByAttributes(anchor: AnchorData, documentRef: Document): AnchorMatch | null {
  const selectors = buildAttributeSelectors(anchor);
  const candidates = new Set<Element>();

  for (const selector of selectors) {
    for (const candidate of Array.from(documentRef.querySelectorAll(selector))) {
      candidates.add(candidate);
    }
  }

  let best: { element: Element; confidence: number } | null = null;
  for (const candidate of candidates) {
    const confidence = scoreCandidate(anchor, candidate);
    if (!best || confidence > best.confidence) best = { element: candidate, confidence };
  }

  if (best && best.confidence >= MATCH_CONFIDENCE_THRESHOLD) {
    return { status: 'matched', element: best.element, confidence: best.confidence, strategy: 'attributes' };
  }

  return null;
}

function buildAttributeSelectors(anchor: AnchorData) {
  const selectors: string[] = [];
  const tag = anchor.tagName.toLowerCase();

  if (anchor.id) selectors.push(`${tag}#${cssEscape(anchor.id)}`);
  if (anchor.ariaLabel) selectors.push(`${tag}[aria-label="${cssEscape(anchor.ariaLabel)}"]`);
  if (anchor.href) selectors.push(`${tag}[href="${cssEscape(anchor.href)}"]`);
  if (anchor.className) {
    const firstClass = anchor.className.trim().split(/\s+/)[0];
    if (firstClass) selectors.push(`${tag}.${cssEscape(firstClass)}`);
  }

  selectors.push(tag);

  return selectors;
}

function scoreCandidate(anchor: AnchorData, candidate: Element) {
  let score = 0;

  if (candidate.tagName.toUpperCase() === anchor.tagName.toUpperCase()) score += 30;
  if (anchor.id && candidate.id === anchor.id) score += 35;
  else if (anchor.id && candidate.id && candidate.id !== anchor.id) score -= 30;
  if (anchor.href && getCandidateHref(candidate) === anchor.href) score += 25;
  else if (anchor.href && getCandidateHref(candidate) && getCandidateHref(candidate) !== anchor.href) score -= 25;
  if (anchor.ariaLabel && candidate.getAttribute('aria-label') === anchor.ariaLabel) score += 20;
  else if (anchor.ariaLabel && candidate.getAttribute('aria-label') && candidate.getAttribute('aria-label') !== anchor.ariaLabel) score -= 20;
  if (anchor.className && classOverlap(anchor.className, getClassName(candidate)) > 0) score += 10;

  const anchorText = normalizeText(anchor.textContent);
  const candidateText = normalizeText(candidate.textContent).slice(0, MAX_TEXT_SNAPSHOT_LENGTH);
  if (anchorText && candidateText) {
    if (anchorText === candidateText) score += 25;
    else if (candidateText.includes(anchorText) || anchorText.includes(candidateText)) score += 12;
  }

  return score;
}

function getCandidateHref(candidate: Element) {
  return candidate instanceof HTMLAnchorElement ? candidate.href : candidate.getAttribute('href')?.trim();
}

function querySelector(selector: string, documentRef: Document) {
  try {
    return documentRef.querySelector(selector);
  } catch {
    return null;
  }
}

function isUniqueSelector(selector: string, documentRef: Document) {
  try {
    return documentRef.querySelectorAll(selector).length === 1;
  } catch {
    return false;
  }
}

function getElementIndex(element: Element) {
  if (!element.parentElement) return 0;

  return Array.from(element.parentElement.children).indexOf(element);
}

function getClassName(element: Element) {
  if (typeof element.className === 'string') return element.className.trim();

  return element.getAttribute('class')?.trim() ?? '';
}

function classOverlap(left: string, right: string) {
  const leftSet = new Set(left.split(/\s+/).filter(Boolean));
  const rightSet = new Set(right.split(/\s+/).filter(Boolean));
  let overlap = 0;

  for (const className of leftSet) {
    if (rightSet.has(className)) overlap += 1;
  }

  return overlap;
}

function normalizeText(value: string | null | undefined) {
  return value?.replace(/\s+/g, ' ').trim() ?? '';
}

function cssEscape(value: string) {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }

  return value.replace(/[^a-zA-Z0-9_-]/g, (character) => `\\${character}`);
}

function withoutUndefined<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as T;
}
