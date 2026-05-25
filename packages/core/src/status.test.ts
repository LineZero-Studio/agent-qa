import { describe, expect, it } from 'vitest';
import { assertAgentCanSetStatus, isAgentAllowedStatus, isHumanOnlyStatus, isNoteStatus } from './status.js';

describe('status rules', () => {
  it('recognizes supported note statuses', () => {
    expect(isNoteStatus('open')).toBe(true);
    expect(isNoteStatus('attempted')).toBe(true);
    expect(isNoteStatus('unknown')).toBe(false);
  });

  it('separates agent-allowed and human-only statuses', () => {
    expect(isAgentAllowedStatus('attempted')).toBe(true);
    expect(isAgentAllowedStatus('needs_review')).toBe(true);
    expect(isAgentAllowedStatus('verified')).toBe(false);

    expect(isHumanOnlyStatus('verified')).toBe(true);
    expect(isHumanOnlyStatus('wont_fix')).toBe(true);
    expect(isHumanOnlyStatus('attempted')).toBe(false);
  });

  it('throws when an agent tries to set a human-only status', () => {
    expect(() => assertAgentCanSetStatus('verified')).toThrow(/Agents cannot set/);
    expect(() => assertAgentCanSetStatus('wont_fix')).toThrow(/Agents cannot set/);
    expect(() => assertAgentCanSetStatus('attempted')).not.toThrow();
  });
});
