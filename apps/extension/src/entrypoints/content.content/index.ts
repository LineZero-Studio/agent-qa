import './overlay.css';
import { createAnchorData, matchAnchor } from '../../lib/anchors';
import { humanCopy } from '../../lib/human-config';
import { ACTIVE_TAB_PORT, type ActiveTabMessage } from '../../lib/messages';
import { isModifierPressed, type ModifierKey } from '../../lib/modifier';
import { createPageNoteContext, createPinnedNoteContext } from '../../lib/note-context';
import { shouldSkipNavigationClickWarning } from './navigation-warning';
import { createQaOverlay } from './overlay';
import type { PinnedNote } from '@agent-qa/core';

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  registration: 'runtime',
  cssInjectionMode: 'ui',
  async main(ctx) {
    const overlay = await createQaOverlay(ctx);
    let activeModifier: ModifierKey | null = null;
    let activePort: chrome.runtime.Port | null = null;
    let currentNotes: PinnedNote[] = [];
    let reanchorNoteId: string | null = null;
    let hasActiveCollection = false;
    let canSaveOnNavigate = false;

    browser.runtime.onConnect.addListener((port) => {
      if (port.name !== ACTIVE_TAB_PORT) return;
      activePort = port;

      port.postMessage({ type: 'QA_CONTENT_READY', url: location.href, title: document.title, context: createPageNoteContext() });

      port.onDisconnect.addListener(() => {
        if (activePort === port) activePort = null;
      });

      port.onMessage.addListener((message: ActiveTabMessage) => {
        if (message.type === 'QA_COLLECTION_STARTED') {
          activeModifier = message.modifier;
          hasActiveCollection = true;
          overlay.setStatus(`Collection active on ${new URL(message.pageUrl).hostname}`);
        }

        if (message.type === 'QA_COLLECTION_ACTIVITY_CHANGED') {
          hasActiveCollection = message.hasActiveCollection;
          canSaveOnNavigate = message.canSave;
        }

        if (message.type === 'QA_MODIFIER_CHANGED') {
          activeModifier = message.modifier;
        }

        if (message.type === 'QA_RENDER_PINNED_NOTES') {
          currentNotes = message.notes;
          overlay.renderPins(message.notes, {
            onSelect(commentId) {
              activePort?.postMessage({ type: 'QA_PIN_SELECTED', commentId });
            },
            onSave(commentId, body) {
              activePort?.postMessage({ type: 'QA_COMMENT_UPDATED', commentId, body });
            },
            onDelete(commentId) {
              activePort?.postMessage({ type: 'QA_COMMENT_DELETED', commentId });
            },
            onMove(commentId, pinPlacement) {
              activePort?.postMessage({ type: 'QA_PIN_MOVED', commentId, pinPlacement });
            },
            onMeasured(orderedCommentIds, unmatchedCommentIds) {
              activePort?.postMessage({ type: 'QA_COMMENTS_MEASURED', orderedCommentIds, unmatchedCommentIds });
            },
          });
        }

        if (message.type === 'QA_CLEAR_OVERLAY') {
          overlay.clear();
        }

        if (message.type === 'QA_REANCHOR_COMMENT') {
          reanchorNoteId = message.commentId;
          overlay.setStatus('Click the new element for this note.');
        }

        if (message.type === 'QA_FOCUS_COMMENT') {
          openExistingCommentEditor(message.commentId);
        }
      });
    });

    ctx.addEventListener(document, 'mousemove', (event) => {
      if (reanchorNoteId) {
        const target = event.target instanceof Element ? event.target : null;
        overlay.showElementHighlight(target);
        return;
      }

      if (!activeModifier || !isModifierPressed(event, activeModifier)) {
        overlay.hideHighlight();
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      overlay.showElementHighlight(target);
    });

    ctx.addEventListener(document, 'keyup', () => overlay.hideHighlight());

    ctx.addEventListener(
      document,
      'click',
      (event) => {
        if (!hasActiveCollection || shouldSkipNavigationClickWarning(event, activeModifier, Boolean(reanchorNoteId))) return;
        if (!(event.target instanceof Element)) return;

        const anchor = event.target.closest('a[href]');
        if (!(anchor instanceof HTMLAnchorElement)) return;
        if (!isPageLeavingUrl(anchor.href)) return;

        event.preventDefault();
        event.stopPropagation();

        const message = canSaveOnNavigate
          ? 'Leave this page? Save your QA draft before exiting?'
          : 'Leave this page? This QA collection has no savable notes yet.';
        const shouldLeave = window.confirm(message);

        if (shouldLeave) {
          location.href = anchor.href;
        }
      },
      true,
    );

    ctx.addEventListener(
      document,
      'submit',
      (event) => {
        if (!hasActiveCollection) return;
        if (!(event.target instanceof HTMLFormElement)) return;
        if (!isPageLeavingUrl(event.target.action || location.href)) return;

        const shouldSubmit = window.confirm(
          canSaveOnNavigate
            ? 'Submit this form and leave the page? Save your QA draft first if needed.'
            : 'Submit this form and leave the page? This QA collection has no savable notes yet.',
        );

        if (!shouldSubmit) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      true,
    );

    ctx.addEventListener(window, 'beforeunload', (event) => {
      if (!hasActiveCollection) return;

      event.preventDefault();
      event.returnValue = '';
    });

    ctx.addEventListener(
      document,
      'click',
      (event) => {
        if (!(event instanceof MouseEvent)) return;

        if (reanchorNoteId) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();

          const target = event.target instanceof Element ? event.target : null;
          if (!target) return;

          const commentId = reanchorNoteId;
          reanchorNoteId = null;
          const anchor = createAnchorData(target);
          const context = createPinnedNoteContext(target);
          const selectorPreview = `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ''}`;
          overlay.hideHighlight();
          overlay.setStatus(humanCopy.comments.reanchoredStatus);
          activePort?.postMessage({ type: 'QA_COMMENT_REANCHORED', commentId, anchor, selectorPreview, context });
          return;
        }

        if (!activeModifier || !isModifierPressed(event, activeModifier)) return;

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        const anchor = createAnchorData(target);
        const context = createPinnedNoteContext(target);
        const selectorPreview = `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ''}`;
        const opened = overlay.openCommentEditor({
          selectorPreview,
          target,
          onSave(body) {
            overlay.setStatus(humanCopy.comments.savedStatus);
            activePort?.postMessage({ type: 'QA_COMMENT_SAVED', anchor, body, selectorPreview, context });
          },
        });

        if (opened) overlay.setStatus(humanCopy.comments.addingStatus);
      },
      true,
    );

    function openExistingCommentEditor(commentId: string) {
      const comment = currentNotes.find((candidate) => candidate.id === commentId);
      if (!comment) return;

      const match = matchAnchor(comment.anchor, document);
      if (match.status !== 'matched') return;

      overlay.openCommentEditor({
        selectorPreview: `${match.element.tagName.toLowerCase()}${match.element.id ? `#${match.element.id}` : ''}`,
        target: match.element,
        initialBody: comment.body,
        onSave(body) {
          activePort?.postMessage({ type: 'QA_COMMENT_UPDATED', commentId, body });
        },
        onDelete() {
          activePort?.postMessage({ type: 'QA_COMMENT_DELETED', commentId });
        },
      });
    }

    function isPageLeavingUrl(url: string) {
      try {
        const next = new URL(url, location.href);
        return next.href !== location.href && next.origin + next.pathname + next.search + next.hash !== location.href;
      } catch {
        return false;
      }
    }
  },
});
