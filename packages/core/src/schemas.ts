import { z } from 'zod';
import {
  ANCHOR_TEXT_SNAPSHOT_MAX_LENGTH,
  CHANGED_FILE_PATH_MAX_LENGTH,
  CHANGED_FILE_SUMMARY_MAX_LENGTH,
  COLLECTION_LABEL_MAX_LENGTH,
  COLLECTION_NOTE_MAX_COUNT,
  COLLECTION_TOKEN_PREFIX,
  IMPLEMENTATION_NOTE_MAX_LENGTH,
  NOTE_BODY_MAX_LENGTH,
} from './constants.js';
import { agentAllowedStatuses, noteStatuses } from './status.js';

export const isoDateTimeSchema = z.string().datetime({ offset: true });

export const idSchema = z.string().trim().min(1).max(120);

export const collectionTokenSchema = z
  .string()
  .regex(new RegExp(`^${COLLECTION_TOKEN_PREFIX}[A-Za-z0-9_-]{24,}$`), {
    message: `Collection token must start with ${COLLECTION_TOKEN_PREFIX} and include a secure token`,
  });

export const collectionLabelSchema = z.string().trim().min(1).max(COLLECTION_LABEL_MAX_LENGTH);

export const noteStatusSchema = z.enum(noteStatuses);

export const agentAllowedStatusSchema = z.enum(agentAllowedStatuses);

export const noteKindSchema = z.enum(['pinned', 'page']);

export const pageInfoSchema = z.object({
  url: z.string().url(),
  title: z.string().max(300).optional(),
});

export const viewportSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const elementBoundsSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().finite().nonnegative(),
  height: z.number().finite().nonnegative(),
});

export const noteContextSchema = z.object({
  capturedAt: isoDateTimeSchema,
  viewport: viewportSchema,
  devicePixelRatio: z.number().positive(),
  element: z
    .object({
      bounds: elementBoundsSchema,
      textSnapshot: z.string().max(ANCHOR_TEXT_SNAPSHOT_MAX_LENGTH).optional(),
    })
    .optional(),
});

export const anchorSnapshotSchema = z.object({
  selector: z.string().min(1).max(2000),
  tagName: z.string().max(80).optional(),
  textContent: z.string().max(ANCHOR_TEXT_SNAPSHOT_MAX_LENGTH).optional(),
  ariaLabel: z.string().max(300).optional(),
  id: z.string().max(300).optional(),
  className: z.string().max(500).optional(),
  href: z.string().max(2000).optional(),
});

export const anchorDataSchema = z.object({
  selector: z.string().min(1).max(2000),
  domPath: z.array(z.number().int().nonnegative()).max(200),
  tagName: z.string().min(1).max(80),
  id: z.string().max(300).optional(),
  className: z.string().max(500).optional(),
  ariaLabel: z.string().max(300).optional(),
  href: z.string().max(2000).optional(),
  textContent: z.string().max(ANCHOR_TEXT_SNAPSHOT_MAX_LENGTH).optional(),
  snapshot: anchorSnapshotSchema,
});

export const pinPlacementSchema = z.object({
  edge: z.enum(['top-left', 'top-right', 'bottom-left', 'bottom-right', 'left', 'right']),
  offsetX: z.number().finite(),
  offsetY: z.number().finite(),
});

export const collectionSchema = z.object({
  id: idSchema,
  token: collectionTokenSchema,
  label: collectionLabelSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

export const baseNoteSchema = z.object({
  id: idSchema,
  collectionId: idSchema,
  status: noteStatusSchema.default('open'),
  body: z.string().trim().min(1).max(NOTE_BODY_MAX_LENGTH),
  pageUrl: z.string().url(),
  pageTitle: z.string().max(300).optional(),
  context: noteContextSchema.optional(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

export const pinnedNoteSchema = baseNoteSchema.extend({
  kind: z.literal('pinned'),
  anchor: anchorDataSchema,
  pinPlacement: pinPlacementSchema.optional(),
});

export const pageNoteSchema = baseNoteSchema.extend({
  kind: z.literal('page'),
  anchor: z.never().optional(),
  pinPlacement: z.never().optional(),
});

export const noteSchema = z.discriminatedUnion('kind', [pinnedNoteSchema, pageNoteSchema]);

export const collectionWithNotesSchema = collectionSchema.extend({
  notes: z.array(noteSchema).max(COLLECTION_NOTE_MAX_COUNT),
});

export const changedFileLinkSchema = z.object({
  id: idSchema,
  noteId: idSchema,
  agentUpdateId: idSchema.optional(),
  path: z.string().trim().min(1).max(CHANGED_FILE_PATH_MAX_LENGTH),
  line: z.number().int().positive().optional(),
  summary: z.string().trim().min(1).max(CHANGED_FILE_SUMMARY_MAX_LENGTH).optional(),
  createdAt: isoDateTimeSchema,
});

export const agentUpdateSchema = z.object({
  id: idSchema,
  noteId: idSchema,
  status: agentAllowedStatusSchema.optional(),
  body: z.string().trim().min(1).max(IMPLEMENTATION_NOTE_MAX_LENGTH).optional(),
  changedFiles: z.array(changedFileLinkSchema).optional(),
  createdAt: isoDateTimeSchema,
});

export const createCollectionRequestSchema = z.object({
  label: collectionLabelSchema,
});

export const updateCollectionRequestSchema = z.object({
  label: collectionLabelSchema.optional(),
});

const createBaseNoteRequestSchema = z.object({
  body: z.string().trim().min(1).max(NOTE_BODY_MAX_LENGTH),
  page: pageInfoSchema,
  context: noteContextSchema.optional(),
});

export const createPinnedNoteRequestSchema = createBaseNoteRequestSchema.extend({
  kind: z.literal('pinned'),
  anchor: anchorDataSchema,
  pinPlacement: pinPlacementSchema.optional(),
});

export const createPageNoteRequestSchema = createBaseNoteRequestSchema.extend({
  kind: z.literal('page'),
});

export const createNoteRequestSchema = z.discriminatedUnion('kind', [
  createPinnedNoteRequestSchema,
  createPageNoteRequestSchema,
]);

export const updateNoteRequestSchema = z.object({
  body: z.string().trim().min(1).max(NOTE_BODY_MAX_LENGTH).optional(),
  status: noteStatusSchema.optional(),
  anchor: anchorDataSchema.optional(),
  pinPlacement: pinPlacementSchema.nullable().optional(),
  context: noteContextSchema.optional(),
});

export const agentStatusRequestSchema = z.object({
  status: agentAllowedStatusSchema,
  body: z.string().trim().min(1).max(IMPLEMENTATION_NOTE_MAX_LENGTH).optional(),
});

export const appendImplementationNoteRequestSchema = z.object({
  body: z.string().trim().min(1).max(IMPLEMENTATION_NOTE_MAX_LENGTH),
});

export const linkChangedFileRequestSchema = z.object({
  path: z.string().trim().min(1).max(CHANGED_FILE_PATH_MAX_LENGTH),
  line: z.number().int().positive().optional(),
  summary: z.string().trim().min(1).max(CHANGED_FILE_SUMMARY_MAX_LENGTH).optional(),
});

export const urlMatchKindSchema = z.enum(['exact', 'fallback']);

export const noteUrlMatchSchema = z.object({
  note: noteSchema,
  match: urlMatchKindSchema,
});

export const collectionResponseSchema = z.object({
  collection: collectionSchema,
});

export const collectionWithNotesResponseSchema = z.object({
  collection: collectionWithNotesSchema,
});

export const noteResponseSchema = z.object({
  note: noteSchema,
});

export const agentNotesResponseSchema = z.object({
  notes: z.array(noteSchema),
});

export const agentNotesForUrlResponseSchema = z.object({
  requestedUrl: z.string().url(),
  matches: z.array(noteUrlMatchSchema),
});

export const agentUpdateResponseSchema = z.object({
  update: agentUpdateSchema,
});

export const changedFileResponseSchema = z.object({
  changedFile: changedFileLinkSchema,
});

export const apiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.unknown().optional(),
  }),
});

export type CollectionToken = z.infer<typeof collectionTokenSchema>;
export type Collection = z.infer<typeof collectionSchema>;
export type CollectionWithNotes = z.infer<typeof collectionWithNotesSchema>;
export type AnchorSnapshot = z.infer<typeof anchorSnapshotSchema>;
export type AnchorData = z.infer<typeof anchorDataSchema>;
export type PinPlacement = z.infer<typeof pinPlacementSchema>;
export type NoteContext = z.infer<typeof noteContextSchema>;
export type PinnedNote = z.infer<typeof pinnedNoteSchema>;
export type PageNote = z.infer<typeof pageNoteSchema>;
export type Note = z.infer<typeof noteSchema>;
export type AgentUpdate = z.infer<typeof agentUpdateSchema>;
export type ChangedFileLink = z.infer<typeof changedFileLinkSchema>;
export type CreateCollectionRequest = z.infer<typeof createCollectionRequestSchema>;
export type UpdateCollectionRequest = z.infer<typeof updateCollectionRequestSchema>;
export type CreateNoteRequest = z.infer<typeof createNoteRequestSchema>;
export type UpdateNoteRequest = z.infer<typeof updateNoteRequestSchema>;
export type AgentStatusRequest = z.infer<typeof agentStatusRequestSchema>;
export type AppendImplementationNoteRequest = z.infer<typeof appendImplementationNoteRequestSchema>;
export type LinkChangedFileRequest = z.infer<typeof linkChangedFileRequestSchema>;
export type UrlMatchKind = z.infer<typeof urlMatchKindSchema>;
export type NoteUrlMatch = z.infer<typeof noteUrlMatchSchema>;
export type CollectionResponse = z.infer<typeof collectionResponseSchema>;
export type CollectionWithNotesResponse = z.infer<typeof collectionWithNotesResponseSchema>;
export type NoteResponse = z.infer<typeof noteResponseSchema>;
export type AgentNotesResponse = z.infer<typeof agentNotesResponseSchema>;
export type AgentNotesForUrlResponse = z.infer<typeof agentNotesForUrlResponseSchema>;
export type AgentUpdateResponse = z.infer<typeof agentUpdateResponseSchema>;
export type ChangedFileResponse = z.infer<typeof changedFileResponseSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
