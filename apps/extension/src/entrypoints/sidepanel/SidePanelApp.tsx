import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useEffect, useRef, useState } from 'react';
import {
  COLLECTION_NOTE_MAX_COUNT,
  NOTE_BODY_MAX_LENGTH,
  type AnchorData,
  type CollectionWithNotes,
  type CreateNoteRequest,
  type Note,
  type NoteContext,
  type PageNote,
  type PinPlacement,
  type PinnedNote,
} from '@agent-qa/core';
import { isSameAnchor } from '../../lib/anchors';
import { humanCopy, humanUiDefaults } from '../../lib/human-config';
import {
  buildCollectionApiLink,
  CollectionTokenParseError,
  createHostedCollection,
  createHostedNote,
  deleteHostedNote,
  HumanApiError,
  loadHostedCollection,
  parseCollectionTokenInput,
  updateHostedNote,
} from '../../lib/human-api-client';
import { ACTIVE_TAB_PORT, type ContentScriptMessage } from '../../lib/messages';
import { modifierKeys, modifierLabel, type ModifierKey } from '../../lib/modifier';
import { clearPendingLoad, discardDraftForUrl, getDraftForUrl, getModifierPreference, getPendingLoad, saveDraft, setModifierPreference } from '../../lib/storage';
import {
  createEmptyDraftCollection,
  createPageDraftNote,
  createPinnedDraftNote,
  isPageNote,
  isPinnedNote,
  type DraftCollection,
} from '../../lib/collection-state';

export function SidePanelApp() {
  const [activeTab, setActiveTab] = useState<chrome.tabs.Tab | null>(null);
  const [modifier, setModifier] = useState<ModifierKey | null>(null);
  const [draft, setDraft] = useState<DraftCollection | null>(null);
  const [recoverableDraft, setRecoverableDraft] = useState<DraftCollection | null>(null);
  const [collectionLabel, setCollectionLabel] = useState('');
  const [isNewCollectionOpen, setNewCollectionOpen] = useState(false);
  const [isLoadCollectionOpen, setLoadCollectionOpen] = useState(false);
  const [isPageNoteOpen, setPageNoteOpen] = useState(false);
  const [editingPageNoteId, setEditingPageNoteId] = useState<string | null>(null);
  const [pageNoteBody, setPageNoteBody] = useState('');
  const [loadInput, setLoadInput] = useState('');
  const [hostedLink, setHostedLink] = useState('');
  const [isNetworkBusy, setNetworkBusy] = useState(false);
  const [status, setStatus] = useState('Open a page and start an Agent QA collection.');
  const [pageOrderIds, setPageOrderIds] = useState<string[]>([]);
  const [unmatchedNoteIds, setUnmatchedNoteIds] = useState<string[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [activePageContext, setActivePageContext] = useState<NoteContext | null>(null);
  const portRef = useRef<chrome.runtime.Port | null>(null);
  const draftRef = useRef<DraftCollection | null>(null);

  useEffect(() => {
    void initialize();
  }, []);

  useEffect(() => {
    draftRef.current = draft;
    if (draft) {
      postCollectionState(portRef.current, draft);
      return;
    }

    portRef.current?.postMessage({ type: 'QA_RENDER_PINNED_NOTES', notes: [] });
    portRef.current?.postMessage({ type: 'QA_COLLECTION_ACTIVITY_CHANGED', hasActiveCollection: false, canSave: false });
  }, [draft]);

  useEffect(() => {
    function onTabUpdated(tabId: number, changeInfo: chrome.tabs.OnUpdatedInfo) {
      if (tabId !== activeTab?.id || changeInfo.status !== 'complete' || !draftRef.current) return;

      void reconnectActiveCollection(tabId);
    }

    browser.tabs.onUpdated.addListener(onTabUpdated);
    return () => browser.tabs.onUpdated.removeListener(onTabUpdated);
  }, [activeTab?.id]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Delete' || !selectedNoteId) return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;

      event.preventDefault();
      requestDeleteNote(selectedNoteId);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNoteId]);

  async function initialize() {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    setActiveTab(tab ?? null);
    const preferredModifier = await getModifierPreference();
    setModifier(preferredModifier);

    if (tab?.url) {
      const existing = await getDraftForUrl(tab.url);
      if (existing) setRecoverableDraft(existing);
    }

    if (tab?.id) {
      const pendingLoad = await getPendingLoad(tab.id, humanUiDefaults.storage.pendingLoadTtlMs);
      if (pendingLoad) {
        await clearPendingLoad(tab.id);
        await loadCollectionFromInput(pendingLoad, tab, preferredModifier);
      }
    }
  }

  async function ensureContentPort(tabId: number) {
    await browser.runtime.sendMessage({ type: 'QA_SETUP_CONTENT_SCRIPT', tabId });

    portRef.current?.disconnect();
    const port = browser.tabs.connect(tabId, { name: ACTIVE_TAB_PORT });
    port.onDisconnect.addListener(() => {
      if (portRef.current === port) portRef.current = null;
    });
    port.onMessage.addListener((message: ContentScriptMessage) => {
      if (message.type === 'QA_CONTENT_READY') {
        setActivePageContext(message.context ?? null);
        setStatus(`Connected to ${new URL(message.url).hostname}`);
        postCollectionState(port, draftRef.current);
      }

      if (message.type === 'QA_COMMENT_SAVED') {
        void handlePinnedNoteSaved(message.anchor, message.body, message.context);
      }

      if (message.type === 'QA_PIN_SELECTED') {
        setSelectedNoteId(message.commentId);
      }

      if (message.type === 'QA_COMMENT_UPDATED') {
        void handleNoteUpdated(message.commentId, message.body);
      }

      if (message.type === 'QA_COMMENT_DELETED') {
        void handleNoteDeleted(message.commentId);
      }

      if (message.type === 'QA_COMMENT_REANCHORED') {
        void handleNoteReanchored(message.commentId, message.anchor, message.context);
      }

      if (message.type === 'QA_PIN_MOVED') {
        void handlePinMoved(message.commentId, message.pinPlacement);
      }

      if (message.type === 'QA_COMMENTS_MEASURED') {
        setPageOrderIds(message.orderedCommentIds);
        setUnmatchedNoteIds(message.unmatchedCommentIds);
      }
    });
    portRef.current = port;

    return port;
  }

  async function activateCollection(nextDraft: DraftCollection, tab: chrome.tabs.Tab | null = activeTab) {
    draftRef.current = nextDraft;
    setDraft(nextDraft);

    if (tab?.id) {
      const port = await ensureContentPort(tab.id);
      postCollectionState(port, nextDraft);
    }
  }

  async function reconnectActiveCollection(tabId: number) {
    const currentDraft = draftRef.current;
    if (!currentDraft) return;

    try {
      const port = await ensureContentPort(tabId);
      postCollectionState(port, currentDraft);
    } catch (error) {
      setStatus(getFriendlyErrorMessage(error));
    }
  }

  async function startCollection() {
    if (!activeTab?.id || !activeTab.url) return;
    const trimmedLabel = collectionLabel.trim();
    if (!trimmedLabel) return;

    const nextDraft = createEmptyDraftCollection({
      label: trimmedLabel,
      pageUrl: activeTab.url,
      pageTitle: activeTab.title,
      modifier,
    });

    await activateCollection(nextDraft);
    setHostedLink('');
    setNewCollectionOpen(false);
    setCollectionLabel('');
    setStatus('Draft collection started. Choose a modifier in settings before adding pinned notes.');
  }

  async function updateModifier(nextModifier: ModifierKey) {
    await setModifierPreference(nextModifier);
    setModifier(nextModifier);
    portRef.current?.postMessage({ type: 'QA_MODIFIER_CHANGED', modifier: nextModifier });
  }

  async function handlePinnedNoteSaved(anchor: AnchorData, body: string, context?: NoteContext) {
    const currentDraft = draftRef.current;

    if (!currentDraft) {
      setStatus('Start an Agent QA collection before adding notes.');
      return;
    }

    const existingIndex = currentDraft.notes
      .filter(isPinnedNote)
      .findIndex((note) => isSameAnchor(note.anchor, anchor));
    if (existingIndex >= 0) {
      setStatus(humanCopy.comments.duplicateStatus);
      return;
    }

    if (currentDraft.notes.length >= COLLECTION_NOTE_MAX_COUNT) {
      setStatus(`This collection already has the maximum ${COLLECTION_NOTE_MAX_COUNT} notes.`);
      return;
    }

    await createNoteForCurrentCollection({
      draft: currentDraft,
      note: createPinnedDraftNote({
        collectionId: currentDraft.localId,
        pageUrl: currentDraft.page.url,
        pageTitle: currentDraft.page.title,
        anchor,
        body,
        ...(context ? { context } : {}),
      }),
      successStatus: humanCopy.comments.savedStatus,
    });
  }

  async function handleNoteUpdated(noteId: string, body: string) {
    const currentDraft = draftRef.current;
    if (!currentDraft) return;
    const currentNote = currentDraft.notes.find((note) => note.id === noteId);
    if (!currentNote) return;

    if (currentDraft.state === 'hosted' && currentDraft.token) {
      setStatus('Saving note...');

      try {
        const savedNote = await updateHostedNote(currentDraft.token, noteId, { body });
        replaceNote(currentDraft.localId, savedNote);
        setStatus('Note updated.');
      } catch (error) {
        setStatus(getFriendlyErrorMessage(error));
      }

      return;
    }

    const nextDraft = touchCollection({
      ...currentDraft,
      notes: currentDraft.notes.map((note) =>
        note.id === noteId ? { ...note, body, updatedAt: new Date().toISOString() } : note,
      ),
    });

    draftRef.current = nextDraft;
    setDraft(nextDraft);
    setStatus('Note updated.');
  }

  async function handleNoteDeleted(noteId: string) {
    const currentDraft = draftRef.current;
    if (!currentDraft) return;

    if (currentDraft.state === 'hosted' && currentDraft.token) {
      setStatus('Deleting note...');

      try {
        await deleteHostedNote(currentDraft.token, noteId);
      } catch (error) {
        setStatus(getFriendlyErrorMessage(error));
        return;
      }
    }

    const nextDraft = touchCollection({
      ...currentDraft,
      notes: currentDraft.notes.filter((note) => note.id !== noteId),
    });

    draftRef.current = nextDraft;
    setDraft(nextDraft);
    if (selectedNoteId === noteId) setSelectedNoteId(null);
    setStatus('Note deleted.');
  }

  async function handleNoteReanchored(noteId: string, anchor: AnchorData, context?: NoteContext) {
    const currentDraft = draftRef.current;
    if (!currentDraft) return;

    if (currentDraft.state === 'hosted' && currentDraft.token) {
      setStatus('Saving note...');

      try {
        const savedNote = await updateHostedNote(currentDraft.token, noteId, {
          anchor,
          pinPlacement: null,
          ...(context ? { context } : {}),
        });
        replaceNote(currentDraft.localId, savedNote);
        setSelectedNoteId(noteId);
        setStatus(humanCopy.comments.reanchoredStatus);
      } catch (error) {
        setStatus(getFriendlyErrorMessage(error));
      }

      return;
    }

    const nextDraft = touchCollection({
      ...currentDraft,
      notes: currentDraft.notes.map((note) =>
        note.id === noteId && note.kind === 'pinned'
          ? {
              ...note,
              anchor,
              ...(context ? { context } : {}),
              pinPlacement: undefined,
              updatedAt: new Date().toISOString(),
            }
          : note,
      ),
    });

    draftRef.current = nextDraft;
    setDraft(nextDraft);
    setSelectedNoteId(noteId);
    setStatus(humanCopy.comments.reanchoredStatus);
  }

  function requestDeleteNote(noteId: string) {
    if (!window.confirm(humanCopy.comments.deleteConfirm)) return;

    void handleNoteDeleted(noteId);
  }

  function selectNote(noteId: string) {
    setSelectedNoteId(noteId);
    portRef.current?.postMessage({ type: 'QA_FOCUS_COMMENT', commentId: noteId });
  }

  function startReanchor(noteId: string) {
    setSelectedNoteId(noteId);
    portRef.current?.postMessage({ type: 'QA_REANCHOR_COMMENT', commentId: noteId });
    setStatus('Click the new element for this note.');
  }

  async function handlePinMoved(noteId: string, pinPlacement: PinPlacement) {
    const currentDraft = draftRef.current;
    if (!currentDraft) return;

    if (currentDraft.state === 'hosted' && currentDraft.token) {
      setStatus('Saving pin position...');

      try {
        const savedNote = await updateHostedNote(currentDraft.token, noteId, { pinPlacement });
        replaceNote(currentDraft.localId, savedNote);
        setStatus('Pin position saved.');
      } catch (error) {
        setStatus(getFriendlyErrorMessage(error));
      }

      return;
    }

    const nextDraft = touchCollection({
      ...currentDraft,
      notes: currentDraft.notes.map((note) =>
        note.id === noteId && note.kind === 'pinned'
          ? { ...note, pinPlacement, updatedAt: new Date().toISOString() }
          : note,
      ),
    });

    draftRef.current = nextDraft;
    setDraft(nextDraft);
    setStatus('Pin position updated.');
  }

  async function saveLocalDraft() {
    if (!draft) return;
    if (draft.state === 'hosted') {
      setStatus('This collection is hosted. New changes save automatically.');
      return;
    }

    if (draft.notes.length === 0) {
      setStatus(humanCopy.session.noCommentsToSave);
      return;
    }

    const nextDraft = touchCollection({ ...draft, modifier });
    await saveDraft(nextDraft);
    setDraft(nextDraft);
    setStatus('Draft saved locally.');
  }

  async function shareDraft() {
    if (!draft || isNetworkBusy) return;

    setNetworkBusy(true);
    setStatus('Sharing collection...');

    try {
      const collection = await createHostedCollection(draft.label);
      const hostedNotes = await Promise.all(draft.notes.map((note) => createHostedNote(collection.token, toCreateNoteRequest(note))));
      const nextDraft = createHostedDraftFromCollection({ ...collection, notes: hostedNotes }, draft, activeTab, modifier);
      const link = buildCollectionApiLink(collection.token);

      if (draft.state === 'draft') {
        await discardDraftForUrl(draft.page.url);
      }

      await activateCollection(nextDraft);
      setRecoverableDraft(null);
      setHostedLink(link);
      setSelectedNoteId(null);
      setStatus('Collection shared. Use this link or token when asking an agent to work on the notes.');
    } catch (error) {
      setStatus(getFriendlyErrorMessage(error));
    } finally {
      setNetworkBusy(false);
    }
  }

  async function loadCollectionFromInput(
    input: string,
    tab: chrome.tabs.Tab | null = activeTab,
    modifierOverride: ModifierKey | null = modifier,
  ) {
    if (isNetworkBusy) return;

    setNetworkBusy(true);
    setStatus('Loading hosted collection...');

    try {
      const token = parseCollectionTokenInput(input);
      const collection = await loadHostedCollection(token);
      const nextDraft = createHostedDraftFromCollection(collection, null, tab, modifierOverride);

      await activateCollection(nextDraft, tab);
      setRecoverableDraft(null);
      setHostedLink(buildCollectionApiLink(token));
      setLoadInput('');
      setLoadCollectionOpen(false);
      setSelectedNoteId(null);
      setStatus('Hosted collection loaded. New changes save automatically.');
    } catch (error) {
      setStatus(getFriendlyErrorMessage(error));
    } finally {
      setNetworkBusy(false);
    }
  }

  async function restoreDraft() {
    if (!recoverableDraft) return;
    await activateCollection(recoverableDraft);
    setRecoverableDraft(null);
    setHostedLink(recoverableDraft.token ? buildCollectionApiLink(recoverableDraft.token) : '');
    setStatus('Draft restored.');
  }

  async function discardRecoverableDraft() {
    if (!recoverableDraft) return;
    await discardDraftForUrl(recoverableDraft.page.url);
    setRecoverableDraft(null);
  }

  async function copyHostedLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Collection link copied.');
    } catch {
      setStatus('Select the collection link and copy it.');
    }
  }

  function openNewPageNote() {
    if (!draftRef.current) {
      setStatus('Start an Agent QA collection before adding notes.');
      return;
    }

    setEditingPageNoteId(null);
    setPageNoteBody('');
    setPageNoteOpen(true);
  }

  function openPageNoteEditor(note: PageNote) {
    setEditingPageNoteId(note.id);
    setPageNoteBody(note.body);
    setSelectedNoteId(note.id);
    setPageNoteOpen(true);
  }

  function resetPageNoteEditor() {
    setEditingPageNoteId(null);
    setPageNoteBody('');
  }

  async function savePageNote() {
    const currentDraft = draftRef.current;
    const trimmedBody = pageNoteBody.trim();

    if (!currentDraft) {
      setStatus('Start an Agent QA collection before adding notes.');
      return;
    }

    if (!trimmedBody) {
      setStatus('Add note text before saving.');
      return;
    }

    if (editingPageNoteId) {
      await handleNoteUpdated(editingPageNoteId, trimmedBody);
      setPageNoteOpen(false);
      resetPageNoteEditor();
      return;
    }

    if (currentDraft.notes.length >= COLLECTION_NOTE_MAX_COUNT) {
      setStatus(`This collection already has the maximum ${COLLECTION_NOTE_MAX_COUNT} notes.`);
      return;
    }

    const savedNote = await createNoteForCurrentCollection({
      draft: currentDraft,
      note: createPageDraftNote({
        collectionId: currentDraft.localId,
        pageUrl: currentDraft.page.url,
        pageTitle: currentDraft.page.title,
        body: trimmedBody,
        ...(activePageContext ? { context: activePageContext } : {}),
      }),
      successStatus: 'Page note saved.',
    });

    if (savedNote) {
      setPageNoteOpen(false);
      resetPageNoteEditor();
    }
  }

  async function createNoteForCurrentCollection(input: {
    draft: DraftCollection;
    note: Note;
    successStatus: string;
  }) {
    let savedNote = input.note;

    if (input.draft.state === 'hosted' && input.draft.token) {
      setStatus('Saving note...');

      try {
        savedNote = await createHostedNote(input.draft.token, toCreateNoteRequest(input.note));
      } catch (error) {
        setStatus(getFriendlyErrorMessage(error));
        return null;
      }
    }

    const currentDraft = draftRef.current;
    if (!currentDraft || currentDraft.localId !== input.draft.localId) return null;

    const nextDraft = touchCollection({
      ...currentDraft,
      notes: [...currentDraft.notes, savedNote],
    });

    draftRef.current = nextDraft;
    setDraft(nextDraft);
    setSelectedNoteId(savedNote.id);
    setStatus(input.successStatus);

    return savedNote;
  }

  function replaceNote(collectionId: string, replacement: Note) {
    const currentDraft = draftRef.current;
    if (!currentDraft || currentDraft.localId !== collectionId) return;

    const nextDraft = touchCollection({
      ...currentDraft,
      notes: currentDraft.notes.map((note) => (note.id === replacement.id ? replacement : note)),
    });

    draftRef.current = nextDraft;
    setDraft(nextDraft);
  }

  const canStart = collectionLabel.trim().length > 0 && collectionLabel.trim().length <= 120;
  const pageNotes = getPageNotes(draft);
  const matchedPinnedNotes = getMatchedPinnedNotes(draft, pageOrderIds, unmatchedNoteIds);
  const unmatchedPinnedNotes = getUnmatchedPinnedNotes(draft, unmatchedNoteIds);

  return (
    <main className="sidepanel">
      <header className="sidepanel__header">
        <div>
          <p className="eyebrow">Agent QA</p>
          <h1>Note collection</h1>
        </div>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger className="button button--ghost">Settings</DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="menu" align="end">
              <DropdownMenu.Label className="menu__label">Modifier key</DropdownMenu.Label>
              {modifierKeys.map((key) => (
                <DropdownMenu.Item className="menu__item" key={key} onSelect={() => void updateModifier(key)}>
                  {modifier === key ? '[selected] ' : ''}{modifierLabel(key)}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </header>

      {recoverableDraft ? (
        <section className="notice">
          <strong>{humanCopy.session.restoreDraftTitle}</strong>
          <p>{humanCopy.session.restoreDraftBody}</p>
          <div className="row">
            <button className="button" type="button" onClick={restoreDraft}>Restore</button>
            <button className="button button--ghost" type="button" onClick={() => void discardRecoverableDraft()}>Discard</button>
          </div>
        </section>
      ) : null}

      <section className="panel-card">
        <p className="muted">{activeTab?.url ?? 'No active page detected.'}</p>
        <p className="status">{status}</p>
        <div className="actions">
          <Dialog.Root open={isNewCollectionOpen} onOpenChange={setNewCollectionOpen}>
            <Dialog.Trigger className="button">New collection</Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="dialog-overlay" />
              <Dialog.Content className="dialog-content">
                <Dialog.Title>New Agent QA Collection</Dialog.Title>
                <Dialog.Description>Name this QA pass before starting.</Dialog.Description>
                <label className="field">
                  <span>Collection label</span>
                  <input
                    value={collectionLabel}
                    maxLength={120}
                    placeholder="Homepage polish pass"
                    onChange={(event) => setCollectionLabel(event.target.value)}
                  />
                </label>
                {!modifier ? <p className="warning">Choose a modifier key in Settings before creating pinned notes.</p> : null}
                <div className="row row--end">
                  <Dialog.Close className="button button--ghost">Cancel</Dialog.Close>
                  <button className="button" type="button" disabled={!canStart || isNetworkBusy} onClick={() => void startCollection()}>
                    Start collection
                  </button>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          <button className="button button--secondary" type="button" disabled={!draft || draft.state === 'hosted' || isNetworkBusy} onClick={() => void saveLocalDraft()}>
            Save draft
          </button>
          <button className="button button--secondary" type="button" disabled={!draft || draft.state === 'hosted' || isNetworkBusy} onClick={() => void shareDraft()}>
            {isNetworkBusy ? 'Working...' : 'Share'}
          </button>
          <Dialog.Root open={isLoadCollectionOpen} onOpenChange={setLoadCollectionOpen}>
            <Dialog.Trigger className="button button--ghost" disabled={isNetworkBusy}>Load</Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="dialog-overlay" />
              <Dialog.Content className="dialog-content">
                <Dialog.Title>Load Agent QA Collection</Dialog.Title>
                <Dialog.Description>Paste a collection token or link.</Dialog.Description>
                <label className="field">
                  <span>Token or link</span>
                  <input
                    value={loadInput}
                    placeholder="aq_..."
                    onChange={(event) => setLoadInput(event.target.value)}
                  />
                </label>
                <div className="row row--end">
                  <Dialog.Close className="button button--ghost">Cancel</Dialog.Close>
                  <button
                    className="button"
                    type="button"
                    disabled={!loadInput.trim() || isNetworkBusy}
                    onClick={() => void loadCollectionFromInput(loadInput)}
                  >
                    Load collection
                  </button>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </section>

      {hostedLink ? (
        <section className="share-output">
          <label className="field">
            <span>Collection link</span>
            <input readOnly value={hostedLink} onFocus={(event) => event.currentTarget.select()} />
          </label>
          <div className="row">
            <button className="button button--ghost" type="button" onClick={() => void copyHostedLink(hostedLink)}>
              Copy link
            </button>
            <code>{draft?.token}</code>
          </div>
        </section>
      ) : null}

      <section className="comments">
        <div className="comments__header">
          <h2>{humanCopy.comments.heading}</h2>
          <span>{draft?.notes.length ?? 0}/{COLLECTION_NOTE_MAX_COUNT}</span>
        </div>
        <Dialog.Root
          open={isPageNoteOpen}
          onOpenChange={(open) => {
            setPageNoteOpen(open);
            if (!open) resetPageNoteEditor();
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="dialog-overlay" />
            <Dialog.Content className="dialog-content">
              <Dialog.Title>{editingPageNoteId ? 'Edit Page Note' : 'Add Page Note'}</Dialog.Title>
              <Dialog.Description>Write an unattached note for this page.</Dialog.Description>
              <label className="field">
                <span>Note</span>
                <textarea
                  value={pageNoteBody}
                  maxLength={NOTE_BODY_MAX_LENGTH}
                  placeholder={humanCopy.comments.placeholder}
                  onChange={(event) => setPageNoteBody(event.target.value)}
                />
              </label>
              <div className="row row--end">
                <Dialog.Close className="button button--ghost">Cancel</Dialog.Close>
                <button
                  className="button"
                  type="button"
                  disabled={!pageNoteBody.trim() || isNetworkBusy}
                  onClick={() => void savePageNote()}
                >
                  Save note
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <div className="comments__body">
          <div className="comments__toolbar">
            <button className="button button--ghost" type="button" disabled={!draft || isNetworkBusy} onClick={openNewPageNote}>
              Add page note
            </button>
          </div>
          {draft?.notes.length ? (
            <>
              {pageNotes.length ? (
                <ol className="page-notes">
                  {pageNotes.map((note) => (
                    <li className="page-note-row" key={note.id}>
                      <button
                        className={`page-note-card${selectedNoteId === note.id ? ' page-note-card--selected' : ''}`}
                        type="button"
                        onClick={() => setSelectedNoteId(note.id)}
                      >
                        <span className="note-card__meta">
                          <strong>Page</strong>
                          <span className={`note-status note-status--${note.status}`}>{getNoteStatusLabel(note)}</span>
                        </span>
                        <p>{note.body}</p>
                      </button>
                      <div className="page-note-actions">
                        <button className="button button--ghost" type="button" onClick={() => openPageNoteEditor(note)}>
                          Edit
                        </button>
                        <button className="comment-delete" type="button" onClick={() => requestDeleteNote(note.id)}>
                          {humanCopy.comments.deleteComment}
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : null}
              <ol>
                {matchedPinnedNotes.map((note, index) => (
                  <li className="comment-row-shell" key={note.id}>
                    <button
                      className={`comment-row${selectedNoteId === note.id ? ' comment-row--selected' : ''}`}
                      type="button"
                      onClick={() => selectNote(note.id)}
                    >
                      <span>{index + 1}</span>
                      <span className="comment-row__content">
                        <p>{note.body || humanCopy.comments.placeholder}</p>
                        <small className={`note-status note-status--${note.status}`}>{getNoteStatusLabel(note)}</small>
                      </span>
                    </button>
                    <button
                      className="comment-delete"
                      type="button"
                      aria-label={`Delete note ${index + 1}`}
                      onClick={() => requestDeleteNote(note.id)}
                    >
                      {humanCopy.comments.deleteComment}
                    </button>
                  </li>
                ))}
              </ol>
              {unmatchedPinnedNotes.length ? (
                <div className="needs-attention">
                  <h3>{humanCopy.comments.needsAttention}</h3>
                  {unmatchedPinnedNotes.map((note) => (
                    <article className="unmatched-comment" key={note.id}>
                      <span className="note-card__meta">
                        <strong>{humanCopy.comments.needsReanchor}</strong>
                        <span className={`note-status note-status--${note.status}`}>{getNoteStatusLabel(note)}</span>
                      </span>
                      <p>{note.body}</p>
                      <small>{note.anchor.snapshot.tagName?.toLowerCase()} {note.anchor.snapshot.textContent}</small>
                      <button className="button button--ghost" type="button" onClick={() => startReanchor(note.id)}>
                        {humanCopy.comments.reanchor}
                      </button>
                      <button className="comment-delete" type="button" onClick={() => requestDeleteNote(note.id)}>
                        {humanCopy.comments.deleteComment}
                      </button>
                    </article>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <p className="muted">No notes yet. Hold your configured modifier and click an element once annotation is enabled.</p>
          )}
        </div>
      </section>
    </main>
  );
}

function touchCollection(collection: DraftCollection): DraftCollection {
  return {
    ...collection,
    updatedAt: new Date().toISOString(),
  };
}

function postCollectionState(port: chrome.runtime.Port | null, draft: DraftCollection | null) {
  if (!port) return;

  if (!draft) {
    port.postMessage({ type: 'QA_RENDER_PINNED_NOTES', notes: [] });
    port.postMessage({ type: 'QA_COLLECTION_ACTIVITY_CHANGED', hasActiveCollection: false, canSave: false });
    return;
  }

  port.postMessage({
    type: 'QA_COLLECTION_STARTED',
    collectionId: draft.localId,
    pageUrl: draft.page.url,
    modifier: draft.modifier,
  });
  port.postMessage({ type: 'QA_RENDER_PINNED_NOTES', notes: draft.notes.filter(isPinnedNote) });
  port.postMessage({
    type: 'QA_COLLECTION_ACTIVITY_CHANGED',
    hasActiveCollection: true,
    canSave: Boolean(draft.notes.length),
  });
}

function getMatchedPinnedNotes(draft: DraftCollection | null, pageOrderIds: string[], unmatchedNoteIds: string[]) {
  if (!draft) return [];

  const pinnedNotes = draft.notes.filter(isPinnedNote);
  const unmatched = new Set(unmatchedNoteIds);
  const byId = new Map(pinnedNotes.map((note) => [note.id, note]));

  if (!pageOrderIds.length) {
    return pinnedNotes.filter((note) => !unmatched.has(note.id));
  }

  return pageOrderIds.map((id) => byId.get(id)).filter((note): note is PinnedNote => Boolean(note));
}

function getUnmatchedPinnedNotes(draft: DraftCollection | null, unmatchedNoteIds: string[]) {
  if (!draft || !unmatchedNoteIds.length) return [];

  const unmatched = new Set(unmatchedNoteIds);
  return draft.notes.filter((note): note is PinnedNote => note.kind === 'pinned' && unmatched.has(note.id));
}

function getPageNotes(draft: DraftCollection | null) {
  if (!draft) return [];

  return draft.notes.filter(isPageNote);
}

function getNoteStatusLabel(note: Note) {
  switch (note.status) {
    case 'attempted':
      return 'Attempted';
    case 'needs_review':
      return 'Needs review';
    case 'verified':
      return 'Verified';
    case 'wont_fix':
      return "Won't fix";
    case 'stale':
      return 'Stale';
    case 'open':
    default:
      return 'Open';
  }
}

function toCreateNoteRequest(note: Note): CreateNoteRequest {
  const page = {
    url: note.pageUrl,
    ...(note.pageTitle ? { title: note.pageTitle } : {}),
  };

  if (note.kind === 'pinned') {
    return {
      kind: 'pinned',
      body: note.body,
      page,
      anchor: note.anchor,
      ...(note.pinPlacement ? { pinPlacement: note.pinPlacement } : {}),
      ...(note.context ? { context: note.context } : {}),
    };
  }

  return {
    kind: 'page',
    body: note.body,
    page,
    ...(note.context ? { context: note.context } : {}),
  };
}

function createHostedDraftFromCollection(
  collection: CollectionWithNotes,
  previousDraft: DraftCollection | null,
  tab: chrome.tabs.Tab | null,
  modifier: ModifierKey | null,
): DraftCollection {
  const firstNote = collection.notes[0];
  const pageUrl = previousDraft?.page.url ?? tab?.url ?? firstNote?.pageUrl ?? 'about:blank';
  const pageTitle = previousDraft?.page.title ?? tab?.title ?? firstNote?.pageTitle;

  return {
    localId: collection.id,
    state: 'hosted',
    token: collection.token,
    label: collection.label,
    page: {
      url: pageUrl,
      ...(pageTitle ? { title: pageTitle } : {}),
    },
    notes: collection.notes,
    modifier: previousDraft?.modifier ?? modifier,
    updatedAt: collection.updatedAt,
  };
}

function getFriendlyErrorMessage(error: unknown) {
  if (error instanceof CollectionTokenParseError) {
    return error.message;
  }

  if (error instanceof HumanApiError) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Something went wrong while talking to the Agent QA API.';
}
