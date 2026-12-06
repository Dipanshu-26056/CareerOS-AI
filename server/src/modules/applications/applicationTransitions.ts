import type { ApplicationStatus } from './application.model.js';

const ALLOWED_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  applied: ['viewed', 'shortlisted', 'rejected', 'withdrawn'],
  viewed: ['shortlisted', 'interview', 'rejected', 'withdrawn'],
  shortlisted: ['interview', 'offer', 'rejected', 'withdrawn'],
  interview: ['offer', 'rejected', 'withdrawn'],
  offer: ['withdrawn'],
  rejected: [],
  withdrawn: []
};

export function canTransitionApplicationStatus(
  fromStatus: ApplicationStatus,
  toStatus: ApplicationStatus
): boolean {
  if (fromStatus === toStatus) {
    return false;
  }
  return ALLOWED_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

export function getAllowedNextStatuses(fromStatus: ApplicationStatus): ApplicationStatus[] {
  return ALLOWED_TRANSITIONS[fromStatus] ?? [];
}
