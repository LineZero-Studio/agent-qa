export const noteStatuses = ['open', 'attempted', 'needs_review', 'verified', 'wont_fix', 'stale'] as const;

export type NoteStatus = (typeof noteStatuses)[number];

export const agentAllowedStatuses = ['attempted', 'needs_review', 'stale'] as const satisfies readonly NoteStatus[];
export type AgentAllowedStatus = (typeof agentAllowedStatuses)[number];

export const humanOnlyStatuses = ['verified', 'wont_fix'] as const satisfies readonly NoteStatus[];
export type HumanOnlyStatus = (typeof humanOnlyStatuses)[number];

const noteStatusSet = new Set<NoteStatus>(noteStatuses);
const agentAllowedStatusSet = new Set<NoteStatus>(agentAllowedStatuses);
const humanOnlyStatusSet = new Set<NoteStatus>(humanOnlyStatuses);

export function isNoteStatus(value: unknown): value is NoteStatus {
  return typeof value === 'string' && noteStatusSet.has(value as NoteStatus);
}

export function isAgentAllowedStatus(value: unknown): value is AgentAllowedStatus {
  return typeof value === 'string' && agentAllowedStatusSet.has(value as NoteStatus);
}

export function isHumanOnlyStatus(value: unknown): value is HumanOnlyStatus {
  return typeof value === 'string' && humanOnlyStatusSet.has(value as NoteStatus);
}

export function assertAgentCanSetStatus(value: unknown): asserts value is AgentAllowedStatus {
  if (!isAgentAllowedStatus(value)) {
    throw new Error(`Agents cannot set note status "${String(value)}".`);
  }
}
