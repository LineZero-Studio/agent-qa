import type { AgentUpdate, ChangedFileLink } from '@agent-qa/core';
import { isAgentAllowedStatus } from '@agent-qa/core';
import type { AgentUpdateRecord, ChangedFileRecord } from '../db/schema.js';

export function mapAgentUpdate(record: AgentUpdateRecord): AgentUpdate {
  return {
    id: record.id,
    noteId: record.noteId,
    ...(isAgentAllowedStatus(record.status) ? { status: record.status } : {}),
    ...(record.body ? { body: record.body } : {}),
    createdAt: record.createdAt.toISOString(),
  };
}

export function mapChangedFile(record: ChangedFileRecord): ChangedFileLink {
  return {
    id: record.id,
    noteId: record.noteId,
    ...(record.agentUpdateId ? { agentUpdateId: record.agentUpdateId } : {}),
    path: record.path,
    ...(record.line ? { line: record.line } : {}),
    ...(record.summary ? { summary: record.summary } : {}),
    createdAt: record.createdAt.toISOString(),
  };
}
