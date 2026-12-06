export type UserRole = 'candidate' | 'employer' | 'admin';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  skills: string[];
  interests: string[];
  education?: {
    institution?: string;
    degree?: string;
    fieldOfStudy?: string;
    graduationYear?: number;
  } | null;
  bio?: string;
  resumeLink?: string;
  createdAt: string;
}

export type CompanyReviewStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'more_info_requested'
  | 'identity_reviewed'
  | 'company_details_reviewed'
  | 'rejected'
  | 'revoked';

export type JobStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'reconfirmation_due'
  | 'closed'
  | 'rejected'
  | 'expired';

export interface CompanySummary {
  _id?: string;
  id?: string;
  name: string;
  domain: string;
  website: string;
  location: string;
  industry?: string;
  size?: string;
  description?: string;
  reviewStatus: CompanyReviewStatus;
  reviewedAt?: string;
}

export interface JobListing {
  _id: string;
  companyId: CompanySummary;
  title: string;
  category: string;
  description: string;
  skills: string[];
  location: string;
  workMode: 'remote' | 'hybrid' | 'onsite';
  stipend: {
    amount: number;
    currency: string;
    period: 'month' | 'week' | 'lump_sum';
    disclosed: boolean;
  };
  durationWeeks: number;
  deadline: string;
  applicationDestination: 'platform' | 'external_company_domain' | 'external_ats';
  externalApplyUrl?: string;
  status: JobStatus;
  confirmedAt?: string;
  reviewedAt?: string;
  applicantCount?: number;
  requiredAssessmentId?: {
    _id: string;
    title: string;
    assessmentType: 'general_dsa' | 'company_procedure';
    difficulty: string;
    durationMinutes: number;
    version: string;
    procedureContext?: string;
    passingPercentage?: number;
  } | null;
  hiringProcedureSteps?: Array<{
    stepOrder: number;
    title: string;
    description: string;
  }>;
  createdAt: string;
}

export interface ApplicationRecord {
  _id: string;
  jobId: JobListing;
  candidateId?: SafeUser & { _id?: string };
  status: 'applied' | 'viewed' | 'shortlisted' | 'interview' | 'offer' | 'rejected' | 'withdrawn';
  coverNote?: string;
  resumeLinkSnapshot?: string;
  sharedPassportToken?: string;
  sharedSkillRecords?: SkillRecordItem[];
  appliedAt: string;
  statusHistory: Array<{
    status: string;
    note?: string;
    changedByRole: string;
    changedAt: string;
  }>;
}

export interface AssessmentSummary {
  _id: string;
  title: string;
  slug: string;
  description: string;
  topic: string;
  assessmentType: 'general_dsa' | 'company_procedure';
  companyId?: { _id: string; name: string; domain: string; reviewStatus: CompanyReviewStatus } | null;
  jobId?: { _id: string; title: string } | null;
  procedureContext?: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  version: string;
  durationMinutes: number;
  passingPercentage: number;
  questionCount: number;
  totalPoints: number;
}

export interface CandidateQuestion {
  questionId: string;
  kind: 'mcq' | 'code_debug_mcq' | 'code_task';
  prompt: string;
  codeSnippet?: string;
  language?: string;
  options: string[];
  starterCode?: string;
  visibleTestCases: Array<{
    label: string;
    inputSummary: string;
    expectedOutput: string;
  }>;
  hiddenTestCaseCount: number;
  points: number;
  skillTag: string;
}

export interface AssessmentAttemptRecord {
  _id: string;
  assessmentId: string | { _id: string; title: string; topic: string; assessmentType: string; version: string };
  assessmentVersion: string;
  status: 'in_progress' | 'submitted' | 'expired';
  startedAt: string;
  expiresAt: string;
  completedAt?: string;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  questionResults: Array<{
    questionId: string;
    skillTag: string;
    earnedPoints: number;
    maxPoints: number;
    passed: boolean;
    feedback: string;
    testCaseResults?: Array<{ label: string; passed: boolean; isHidden: boolean }>;
  }>;
}

export interface SkillRecordItem {
  _id: string;
  skill: string;
  category: 'general_dsa' | 'company_procedure' | 'self_reported';
  sourceType: 'platform_assessment' | 'company_assessment' | 'self_reported';
  score?: number;
  maxScore?: number;
  percentage?: number;
  assessmentId?: { _id: string; title: string; assessmentType: string; version: string };
  companyId?: { _id: string; name: string; domain: string };
  assessmentVersion?: string;
  achievedAt: string;
  visibility: 'private' | 'shared';
  validityNote: string;
}
