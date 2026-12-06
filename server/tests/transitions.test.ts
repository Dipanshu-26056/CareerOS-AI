import { describe, expect, it } from 'vitest';
import {
  canTransitionApplicationStatus,
  getAllowedNextStatuses
} from '../src/modules/applications/applicationTransitions.js';

describe('Application Status Transition Rules', () => {
  it('allows valid forward progression and withdrawal', () => {
    expect(canTransitionApplicationStatus('applied', 'viewed')).toBe(true);
    expect(canTransitionApplicationStatus('applied', 'shortlisted')).toBe(true);
    expect(canTransitionApplicationStatus('shortlisted', 'interview')).toBe(true);
    expect(canTransitionApplicationStatus('interview', 'offer')).toBe(true);
    expect(canTransitionApplicationStatus('viewed', 'withdrawn')).toBe(true);
  });

  it('blocks skipping stages or mutating terminal states', () => {
    expect(canTransitionApplicationStatus('applied', 'offer')).toBe(false);
    expect(canTransitionApplicationStatus('rejected', 'shortlisted')).toBe(false);
    expect(canTransitionApplicationStatus('withdrawn', 'applied')).toBe(false);
    expect(canTransitionApplicationStatus('applied', 'applied')).toBe(false);
    expect(getAllowedNextStatuses('rejected')).toEqual([]);
  });
});
