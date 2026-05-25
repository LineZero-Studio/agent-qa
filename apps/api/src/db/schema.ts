import { index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { AnchorData, NoteContext, PinPlacement } from '@agent-qa/core';

export const noteKind = pgEnum('note_kind', ['pinned', 'page']);
export const noteStatus = pgEnum('note_status', [
  'open',
  'attempted',
  'needs_review',
  'verified',
  'wont_fix',
  'stale',
]);

export const collections = pgTable('collections', {
  id: uuid('id').defaultRandom().primaryKey(),
  token: text('token').notNull().unique(),
  label: text('label').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const notes = pgTable(
  'notes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    collectionId: uuid('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    kind: noteKind('kind').notNull(),
    status: noteStatus('status').default('open').notNull(),
    body: text('body').notNull(),
    pageUrl: text('page_url').notNull(),
    pageTitle: text('page_title'),
    anchorJson: jsonb('anchor_json').$type<AnchorData>(),
    pinPlacementJson: jsonb('pin_placement_json').$type<PinPlacement>(),
    contextJson: jsonb('context_json').$type<NoteContext>(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('notes_collection_id_idx').on(table.collectionId),
    index('notes_collection_page_url_idx').on(table.collectionId, table.pageUrl),
    index('notes_collection_status_idx').on(table.collectionId, table.status),
  ],
);

export const agentUpdates = pgTable('agent_updates', {
  id: uuid('id').defaultRandom().primaryKey(),
  noteId: uuid('note_id')
    .notNull()
    .references(() => notes.id, { onDelete: 'cascade' }),
  status: noteStatus('status'),
  body: text('body'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const changedFiles = pgTable('changed_files', {
  id: uuid('id').defaultRandom().primaryKey(),
  agentUpdateId: uuid('agent_update_id').references(() => agentUpdates.id, { onDelete: 'cascade' }),
  noteId: uuid('note_id')
    .notNull()
    .references(() => notes.id, { onDelete: 'cascade' }),
  path: text('path').notNull(),
  line: integer('line'),
  summary: text('summary'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type CollectionRecord = typeof collections.$inferSelect;
export type NewCollectionRecord = typeof collections.$inferInsert;
export type NoteRecord = typeof notes.$inferSelect;
export type NewNoteRecord = typeof notes.$inferInsert;
export type AgentUpdateRecord = typeof agentUpdates.$inferSelect;
export type NewAgentUpdateRecord = typeof agentUpdates.$inferInsert;
export type ChangedFileRecord = typeof changedFiles.$inferSelect;
export type NewChangedFileRecord = typeof changedFiles.$inferInsert;
