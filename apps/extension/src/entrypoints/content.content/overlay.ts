import { NOTE_BODY_MAX_LENGTH, type PinPlacement, type PinnedNote } from '@agent-qa/core';
import type { ContentScriptContext } from 'wxt/utils/content-script-context';
import { createShadowRootUi } from 'wxt/utils/content-script-ui/shadow-root';
import { matchAnchor } from '../../lib/anchors';
import { humanCopy } from '../../lib/human-config';

type CommentEditorInput = {
  selectorPreview: string;
  target: Element;
  initialBody?: string;
  onSave: (body: string) => void;
  onDelete?: () => void;
};

type PinHandlers = {
  onSelect: (commentId: string) => void;
  onSave: (commentId: string, body: string) => void;
  onDelete: (commentId: string) => void;
  onMove: (commentId: string, pinPlacement: PinPlacement) => void;
  onMeasured: (orderedCommentIds: string[], unmatchedCommentIds: string[]) => void;
};

const PIN_VISIBLE_SIZE = 24;

export async function createQaOverlay(ctx: ContentScriptContext) {
  let root: HTMLElement | null = null;
  let svg: SVGSVGElement | null = null;
  let contentRect: SVGRectElement | null = null;
  let outlineRect: SVGRectElement | null = null;
  let label: HTMLElement | null = null;
  let status: HTMLElement | null = null;
  let pinLayer: HTMLElement | null = null;
  let editor: HTMLElement | null = null;
  let textarea: HTMLTextAreaElement | null = null;
  let deleteButton: HTMLButtonElement | null = null;
  let activeEditorInput: CommentEditorInput | null = null;
  let editorInitialBody = '';
  let rafId: number | null = null;
  let pinRafId: number | null = null;
  let pendingTarget: Element | null = null;
  let renderedPins: Array<{ pin: HTMLElement; element: Element; placement: PinPlacement }> = [];

  const ui = await createShadowRootUi(ctx, {
    name: 'qa-notes-overlay',
    position: 'inline',
    anchor: 'body',
    onMount(container) {
      container.classList.add('qa-notes-overlay-root');

      root = document.createElement('div');
      root.className = 'qa-notes-overlay';

      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.classList.add('qa-notes-highlight-svg');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.display = 'none';

      contentRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      contentRect.classList.add('qa-notes-highlight-fill');

      outlineRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      outlineRect.classList.add('qa-notes-highlight-outline');

      svg.append(contentRect, outlineRect);

      label = document.createElement('div');
      label.className = 'qa-notes-highlight-label';
      label.hidden = true;

      pinLayer = document.createElement('div');
      pinLayer.className = 'qa-notes-pin-layer';

      status = document.createElement('div');
      status.className = 'qa-notes-status';
      status.hidden = true;

      editor = createEditor();

      const portal = document.createElement('div');
      portal.className = 'qa-notes-portal';
      portal.dataset.qaPortal = 'true';

      root.append(svg, label, pinLayer, editor, status, portal);
      container.append(root);
    },
  });

  ui.mount();
  ctx.addEventListener(document, 'scroll', schedulePinPositionUpdate, true);
  ctx.addEventListener(window, 'resize', schedulePinPositionUpdate);

  return {
    setStatus(message: string) {
      if (!status) return;
      status.textContent = message;
      status.hidden = false;
    },
    openCommentEditor(input: CommentEditorInput) {
      return openEditor(input);
    },
    renderPins(comments: PinnedNote[], handlers: PinHandlers) {
      if (!pinLayer) return;

      pinLayer.replaceChildren();
      renderedPins = [];

      const matched: Array<{ comment: PinnedNote; element: Element; rect: DOMRect }> = [];
      const unmatchedCommentIds: string[] = [];

      comments.forEach((comment) => {
        const match = matchAnchor(comment.anchor, document);
        if (match.status !== 'matched') {
          unmatchedCommentIds.push(comment.id);
          return;
        }

        matched.push({ comment, element: match.element, rect: match.element.getBoundingClientRect() });
      });

      matched.sort((left, right) => {
        const topDiff = left.rect.top + window.scrollY - (right.rect.top + window.scrollY);
        if (Math.abs(topDiff) > 2) return topDiff;

        return left.rect.left + window.scrollX - (right.rect.left + window.scrollX);
      });

      matched.forEach(({ comment, element }, index) => {
        const placement = comment.pinPlacement ?? getDefaultPinPlacement(element.getBoundingClientRect());
        const pin = createPin(comment, index + 1, element, placement, handlers);
        renderedPins.push({ pin, element, placement });
        pinLayer?.append(pin);
      });

      handlers.onMeasured(
        matched.map(({ comment }) => comment.id),
        unmatchedCommentIds,
      );
    },
    showElementHighlight(target: Element | null) {
      pendingTarget = target;

      if (rafId !== null) return;

      rafId = requestAnimationFrame(() => {
        rafId = null;
        const nextTarget = pendingTarget;

        if (!svg || !contentRect || !outlineRect || !label || !nextTarget) {
          this.hideHighlight();
          return;
        }

        const rect = nextTarget.getBoundingClientRect();

        if (rect.width <= 0 || rect.height <= 0) {
          this.hideHighlight();
          return;
        }

        setSvgRect(contentRect, rect, 0);
        setSvgRect(outlineRect, rect, 0.5);
        positionLabel(label, nextTarget, rect);

        svg.style.display = '';
        label.hidden = false;
      });
    },
    hideHighlight() {
      pendingTarget = null;

      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }

      if (svg) svg.style.display = 'none';
      if (label) label.hidden = true;
    },
    clear() {
      closeEditor(false);
      this.hideHighlight();
      if (pinRafId !== null) {
        cancelAnimationFrame(pinRafId);
        pinRafId = null;
      }
      renderedPins = [];
      pinLayer?.replaceChildren();
    },
  };

  function createEditor() {
    const editorForm = document.createElement('form');
    editorForm.className = 'qa-notes-editor';
    editorForm.hidden = true;

    const title = document.createElement('div');
    title.className = 'qa-notes-editor__title';
    title.textContent = humanCopy.comments.saveComment;

    textarea = document.createElement('textarea');
    textarea.className = 'qa-notes-editor__textarea';
    textarea.maxLength = NOTE_BODY_MAX_LENGTH;
    textarea.placeholder = humanCopy.comments.placeholder;

    const actions = document.createElement('div');
    actions.className = 'qa-notes-editor__actions';

    deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'qa-notes-editor__button qa-notes-editor__button--danger';
    deleteButton.textContent = humanCopy.comments.deleteComment;
    deleteButton.hidden = true;

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'qa-notes-editor__button qa-notes-editor__button--ghost';
    cancelButton.textContent = 'Cancel';

    const saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.className = 'qa-notes-editor__button';
    saveButton.textContent = humanCopy.comments.saveComment;

    actions.append(deleteButton, cancelButton, saveButton);
    editorForm.append(title, textarea, actions);

    editorForm.addEventListener('submit', (event) => {
      event.preventDefault();
      saveActiveEditor();
    });

    cancelButton.addEventListener('click', () => closeEditor(true));
    deleteButton.addEventListener('click', () => {
      if (!activeEditorInput?.onDelete) return;
      if (!window.confirm(humanCopy.comments.deleteConfirm)) return;

      activeEditorInput.onDelete();
      closeEditor(false);
    });

    return editorForm;
  }

  function createPin(comment: PinnedNote, number: number, element: Element, placement: PinPlacement, handlers: PinHandlers) {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'qa-notes-pin';
    pin.dataset.pinNumber = String(number);
    pin.setAttribute('aria-label', `Open QA comment ${number}`);

    positionPin(pin, element, placement);

    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let currentY = 0;
    let moved = false;

    pin.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();

      startX = event.clientX;
      startY = event.clientY;
      currentX = startX;
      currentY = startY;
      moved = false;
      pin.setPointerCapture(event.pointerId);

      const onMove = (moveEvent: PointerEvent) => {
        currentX = moveEvent.clientX;
        currentY = moveEvent.clientY;
        moved = moved || Math.hypot(currentX - startX, currentY - startY) > 3;

        if (moved) {
          pin.style.transform = pinTransform(currentX, currentY);
        }
      };

      const onUp = (upEvent: PointerEvent) => {
        pin.releasePointerCapture(upEvent.pointerId);
        pin.removeEventListener('pointermove', onMove);
        pin.removeEventListener('pointerup', onUp);

        if (moved) {
          handlers.onMove(comment.id, getPinPlacementFromPoint(currentX, currentY, element.getBoundingClientRect()));
          return;
        }

        handlers.onSelect(comment.id);
        openEditor({
          selectorPreview: `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}`,
          target: element,
          initialBody: comment.body,
          onSave: (body) => handlers.onSave(comment.id, body),
          onDelete: () => handlers.onDelete(comment.id),
        });
      };

      pin.addEventListener('pointermove', onMove);
      pin.addEventListener('pointerup', onUp);
    });

    return pin;
  }

  function schedulePinPositionUpdate() {
    if (pinRafId !== null) return;

    pinRafId = requestAnimationFrame(() => {
      pinRafId = null;
      renderedPins = renderedPins.filter(({ pin, element, placement }) => {
        if (!pin.isConnected || !element.isConnected) {
          pin.remove();
          return false;
        }

        positionPin(pin, element, placement);
        return true;
      });

      if (editor && activeEditorInput && !editor.hidden) {
        positionEditor(editor, activeEditorInput.target.getBoundingClientRect());
      }
    });
  }

  function saveActiveEditor() {
    if (!textarea || !activeEditorInput) return;

    const body = textarea.value.trim();
    if (!body) {
      if (status) {
        status.textContent = 'Add comment text before saving.';
        status.hidden = false;
      }
      return;
    }

    activeEditorInput.onSave(body);
    closeEditor(false);
  }

  function openEditor(input: CommentEditorInput) {
    if (!editor || !textarea || !deleteButton) return false;
    if (!closeEditor(true)) return false;

    activeEditorInput = input;
    editorInitialBody = input.initialBody ?? '';
    textarea.value = editorInitialBody;
    deleteButton.hidden = !input.onDelete;
    positionEditor(editor, input.target.getBoundingClientRect());
    editor.hidden = false;
    textarea.focus();
    return true;
  }

  function closeEditor(confirmIfDirty: boolean) {
    if (!editor || !textarea) return true;

    if (confirmIfDirty && textarea.value.trim() !== editorInitialBody.trim()) {
      const shouldDiscard = window.confirm('Discard this unsaved comment?');
      if (!shouldDiscard) return false;
    }

    textarea.value = '';
    editor.hidden = true;
    activeEditorInput = null;
    editorInitialBody = '';
    return true;
  }
}

function setSvgRect(rectNode: SVGRectElement, rect: DOMRect, inset: number) {
  rectNode.setAttribute('x', `${Math.max(0, rect.left - inset)}`);
  rectNode.setAttribute('y', `${Math.max(0, rect.top - inset)}`);
  rectNode.setAttribute('width', `${Math.max(0, rect.width + inset * 2)}`);
  rectNode.setAttribute('height', `${Math.max(0, rect.height + inset * 2)}`);
}

function positionLabel(label: HTMLElement, target: Element, rect: DOMRect) {
  const tag = target.tagName.toLowerCase();
  const id = target.id ? `#${target.id}` : '';
  const className = getFirstClassName(target);
  const dimensions = `${Math.round(rect.width)} x ${Math.round(rect.height)}`;
  label.textContent = `${tag}${id}${className} ${dimensions}`;

  const labelTop = rect.top >= 30 ? rect.top - 30 : rect.bottom + 8;
  const labelLeft = Math.min(Math.max(8, rect.left), window.innerWidth - 220);

  label.style.transform = `translate(${labelLeft}px, ${Math.max(8, labelTop)}px)`;
}

function getFirstClassName(target: Element) {
  if (!(target instanceof HTMLElement) && !(target instanceof SVGElement)) return '';

  const classValue = typeof target.className === 'string' ? target.className : target.getAttribute('class');
  const firstClass = classValue?.trim().split(/\s+/)[0];

  return firstClass ? `.${firstClass}` : '';
}

function positionEditor(editor: HTMLElement, rect: DOMRect) {
  const preferredLeft = rect.right + 12;
  const fallbackLeft = rect.left;
  const maxLeft = window.innerWidth - 340;
  const left = preferredLeft < maxLeft ? preferredLeft : Math.min(Math.max(8, fallbackLeft), maxLeft);
  const top = Math.min(Math.max(8, rect.top), window.innerHeight - 280);

  editor.style.transform = `translate(${Math.max(8, left)}px, ${Math.max(8, top)}px)`;
}

function positionPin(pin: HTMLElement, element: Element, placement: PinPlacement) {
  const point = getPinPoint(element.getBoundingClientRect(), placement);
  pin.style.transform = pinTransform(point.x, point.y);
}

function pinTransform(x: number, y: number) {
  const half = PIN_VISIBLE_SIZE / 2;
  return `translate(${Math.round(x - half)}px, ${Math.round(y - half)}px)`;
}

function getDefaultPinPlacement(rect: DOMRect): PinPlacement {
  if (rect.right + 32 < window.innerWidth) {
    return { edge: 'top-right', offsetX: 8, offsetY: 0 };
  }

  return { edge: 'top-left', offsetX: -8, offsetY: 0 };
}

function getPinPoint(rect: DOMRect, placement: PinPlacement) {
  const base = getBasePoint(rect, placement.edge);

  return {
    x: base.x + placement.offsetX,
    y: base.y + placement.offsetY,
  };
}

function getPinPlacementFromPoint(x: number, y: number, rect: DOMRect): PinPlacement {
  const edges: PinPlacement['edge'][] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
  let bestEdge = edges[0];
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const edge of edges) {
    const point = getBasePoint(rect, edge);
    const distance = Math.hypot(x - point.x, y - point.y);

    if (distance < bestDistance) {
      bestDistance = distance;
      bestEdge = edge;
    }
  }

  const base = getBasePoint(rect, bestEdge);

  return {
    edge: bestEdge,
    offsetX: Math.round(x - base.x),
    offsetY: Math.round(y - base.y),
  };
}

function getBasePoint(rect: DOMRect, edge: PinPlacement['edge']) {
  switch (edge) {
    case 'top-left':
      return { x: rect.left, y: rect.top };
    case 'top-right':
      return { x: rect.right, y: rect.top };
    case 'bottom-left':
      return { x: rect.left, y: rect.bottom };
    case 'bottom-right':
      return { x: rect.right, y: rect.bottom };
    case 'left':
      return { x: rect.left, y: rect.top + rect.height / 2 };
    case 'right':
      return { x: rect.right, y: rect.top + rect.height / 2 };
  }
}
