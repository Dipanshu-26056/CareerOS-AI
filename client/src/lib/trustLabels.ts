import type { CompanyReviewStatus, JobStatus } from './types';

export interface TrustExplanation {
  label: string;
  tone: 'emerald' | 'teal' | 'amber' | 'red' | 'slate';
  meaning: string;
  doesNotGuarantee: string;
}

export const COMPANY_TRUST_META: Record<CompanyReviewStatus, TrustExplanation> = {
  company_details_reviewed: {
    label: 'Company details reviewed',
    tone: 'emerald',
    meaning:
      'A human reviewer checked the company domain, public website, and official contact channel.',
    doesNotGuarantee:
      'Does not guarantee hiring volume, compensation outcomes, or future conduct.'
  },
  identity_reviewed: {
    label: 'Identity reviewed',
    tone: 'teal',
    meaning:
      'A reviewer checked evidence that the recruiter represents the listed organization.',
    doesNotGuarantee:
      'Does not guarantee that every role stays open or meets every personal preference.'
  },
  submitted: {
    label: 'Review pending',
    tone: 'amber',
    meaning: 'Verification evidence has been submitted and is waiting in the reviewer queue.',
    doesNotGuarantee: 'Unreviewed submissions cannot publish live job listings.'
  },
  under_review: {
    label: 'Under review',
    tone: 'amber',
    meaning: 'A trust reviewer is actively inspecting company and domain evidence.',
    doesNotGuarantee: 'Approval is not complete until a recorded decision is published.'
  },
  more_info_requested: {
    label: 'More info requested',
    tone: 'amber',
    meaning: 'Reviewer asked the employer for additional ownership or contact evidence.',
    doesNotGuarantee: 'Company cannot pass full verification until resolved.'
  },
  draft: {
    label: 'Draft (unsubmitted)',
    tone: 'slate',
    meaning: 'Employer has not submitted company evidence for review yet.',
    doesNotGuarantee: 'Not reviewed.'
  },
  rejected: {
    label: 'Review rejected',
    tone: 'red',
    meaning: 'Verification submission did not meet review criteria; a reason is recorded.',
    doesNotGuarantee: 'Cannot publish approved listings.'
  },
  revoked: {
    label: 'Status revoked',
    tone: 'red',
    meaning: 'Prior verification status was revoked due to stale evidence or policy issues.',
    doesNotGuarantee: 'Listings require re-review.'
  }
};

export const JOB_STATUS_META: Record<JobStatus, TrustExplanation> = {
  approved: {
    label: 'Listing reviewed',
    tone: 'emerald',
    meaning: 'Listing details, deadline, and application destination passed reviewer check.',
    doesNotGuarantee: 'Always verify role fit and interview terms directly with the team.'
  },
  reconfirmation_due: {
    label: 'Reconfirmation due',
    tone: 'amber',
    meaning: 'This listing has not been reconfirmed recently by the employer; it may be near closure.',
    doesNotGuarantee: 'Opening availability may have changed since the last confirmation date.'
  },
  pending_review: {
    label: 'Review pending',
    tone: 'amber',
    meaning: 'Submitted by employer and hidden from public search until a reviewer approves it.',
    doesNotGuarantee: 'Not publicly live yet.'
  },
  draft: {
    label: 'Draft',
    tone: 'slate',
    meaning: 'Saved privately by employer.',
    doesNotGuarantee: 'Not submitted.'
  },
  closed: {
    label: 'Closed',
    tone: 'slate',
    meaning: 'Closed by employer or reviewer; no longer accepting applications.',
    doesNotGuarantee: 'Role closed.'
  },
  rejected: {
    label: 'Rejected',
    tone: 'red',
    meaning: 'Listing did not pass review.',
    doesNotGuarantee: 'Hidden from marketplace.'
  },
  expired: {
    label: 'Expired',
    tone: 'slate',
    meaning: 'Deadline passed.',
    doesNotGuarantee: 'No longer accepting applications.'
  }
};
