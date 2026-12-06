import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { PrepPlan } from '../modules/ai/prepPlan.model.js';
import { Application } from '../modules/applications/application.model.js';
import { Assessment } from '../modules/assessments/assessment.model.js';
import { AssessmentAttempt } from '../modules/assessments/assessmentAttempt.model.js';
import { SkillRecord } from '../modules/assessments/skillRecord.model.js';
import { Company } from '../modules/companies/company.model.js';
import { Job } from '../modules/jobs/job.model.js';
import { Report } from '../modules/trust/report.model.js';
import { VerificationReview } from '../modules/trust/verificationReview.model.js';
import { Notification } from '../modules/users/notification.model.js';
import { User } from '../modules/users/user.model.js';
import { logger } from '../utils/logger.js';

async function seed() {
  await connectDatabase();

  logger.info('Clearing existing demo collections for clean seed...');
  await Promise.all([
    User.deleteMany({}),
    Company.deleteMany({}),
    Job.deleteMany({}),
    Application.deleteMany({}),
    VerificationReview.deleteMany({}),
    Report.deleteMany({}),
    Assessment.deleteMany({}),
    AssessmentAttempt.deleteMany({}),
    SkillRecord.deleteMany({}),
    PrepPlan.deleteMany({}),
    Notification.deleteMany({})
  ]);

  const demoPassHash = await bcrypt.hash('DemoPass123!', 10);

  const [candidate, employer1, employer2, admin] = await User.create([
    {
      name: 'Aarav Kulkarni (Demo Candidate)',
      email: 'candidate@demo.careeros.local',
      passwordHash: demoPassHash,
      role: 'candidate',
      skills: ['TypeScript', 'React', 'Node.js', 'Data Structures & Algorithms', 'Git'],
      interests: ['Backend Systems', 'Developer Tooling', 'Full-Stack Web'],
      bio: 'Final-year B.Tech Computer Science student focused on TypeScript APIs and clean frontend architecture.',
      resumeLink: 'https://example.invalid/aarav-kulkarni-resume.pdf',
      education: {
        institution: 'Pune Institute of Engineering & Computing (Demo)',
        degree: 'B.Tech',
        fieldOfStudy: 'Computer Science',
        graduationYear: 2027
      }
    },
    {
      name: 'Meera Nair (Demo Employer)',
      email: 'employer@demo.careeros.local',
      passwordHash: demoPassHash,
      role: 'employer'
    },
    {
      name: 'Rohan Sen (Demo Employer 2)',
      email: 'employer2@demo.careeros.local',
      passwordHash: demoPassHash,
      role: 'employer'
    },
    {
      name: 'Priya Menon (Trust Reviewer)',
      email: 'reviewer@demo.careeros.local',
      passwordHash: demoPassHash,
      role: 'admin'
    }
  ]);

  const [northstar, kestrel, banyan] = await Company.create([
    {
      name: 'Northstar Ledger Systems (Demo)',
      domain: 'northstarledger.example',
      website: 'https://northstarledger.example',
      contactEmail: 'internships@northstarledger.example',
      industry: 'Fintech Infrastructure',
      size: '50-150',
      location: 'Bengaluru, IN',
      description:
        'Fictional demo company building reconciliation APIs and developer reporting workflows for mid-market finance teams.',
      ownerUserId: employer1._id,
      reviewStatus: 'company_details_reviewed',
      evidenceSummary: 'Matched domain DNS record and corporate recruiter email header.',
      evidenceLinks: ['https://northstarledger.example/careers'],
      reviewedBy: admin._id,
      reviewedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      reviewNote: 'Domain ownership and recruiter contact channel verified.'
    },
    {
      name: 'Kestrel Cloud Tools (Demo)',
      domain: 'kestrelcloud.example',
      website: 'https://kestrelcloud.example',
      contactEmail: 'hiring@kestrelcloud.example',
      industry: 'Developer Platforms',
      size: '20-50',
      location: 'Remote (India)',
      description:
        'Fictional demo team building browser-based log inspection and observability dashboards in React and TypeScript.',
      ownerUserId: employer2._id,
      reviewStatus: 'identity_reviewed',
      evidenceSummary: 'Recruiter authorization verified against company website team directory.',
      reviewedBy: admin._id,
      reviewedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      reviewNote: 'Recruiter identity reviewed; company details check complete.'
    },
    {
      name: 'Banyan Robotics Lab (Demo)',
      domain: 'banyanrobotics.example',
      website: 'https://banyanrobotics.example',
      contactEmail: 'talent@banyanrobotics.example',
      industry: 'Embedded & Robotics',
      size: '10-20',
      location: 'Hyderabad, IN',
      description: 'Fictional demo startup awaiting initial reviewer inspection.',
      ownerUserId: employer2._id,
      reviewStatus: 'submitted',
      evidenceSummary: 'Submitted public incorporation summary and domain contact.'
    }
  ]);

  // 1. General DSA Codebase Assessment (Platform-wide baseline)
  const generalDsaAssessment = await Assessment.create({
    title: 'General DSA Codebase Assessment',
    slug: 'general-dsa-codebase-v1',
    description:
      'Foundational assessment evaluating real DSA codebase debugging, asymptotic complexity reasoning, and deterministic algorithm implementation.',
    topic: 'Data Structures & Algorithms',
    assessmentType: 'general_dsa',
    createdByUserId: admin._id,
    procedureContext:
      'Universal candidate baseline. Tests array hashing, binary search invariants, sliding window boundaries, and LRU cache pointer updates.',
    difficulty: 'intermediate',
    version: '1.0.0',
    durationMinutes: 35,
    passingPercentage: 60,
    published: true,
    questions: [
      {
        questionId: 'dsa-q1',
        kind: 'code_debug_mcq',
        prompt:
          'Inspect this TypeScript binary search helper intended to return the first index >= target (lower_bound). Which bug causes an infinite loop or wrong boundary?',
        language: 'typescript',
        codeSnippet: `function lowerBound(nums: number[], target: number): number {\n  let left = 0;\n  let right = nums.length;\n  while (left < right) {\n    const mid = Math.floor((left + right) / 2);\n    if (nums[mid] < target) {\n      left = mid;\n    } else {\n      right = mid;\n    }\n  }\n  return left;\n}`,
        options: [
          'left = mid should be left = mid + 1 so the search window strictly shrinks when nums[mid] < target',
          'right should be initialized to nums.length - 1',
          'while (left < right) should be while (left <= right)',
          'return left should be return mid'
        ],
        correctOptionIndex: 0,
        explanation:
          'When left = mid and right = left + 1, mid equals left, causing an infinite loop whenever nums[mid] < target. Updating left = mid + 1 guarantees progress.',
        points: 20,
        skillTag: 'Binary Search'
      },
      {
        questionId: 'dsa-q2',
        kind: 'code_debug_mcq',
        prompt:
          'Review this sliding-window function for finding the longest substring without repeating characters. What happens on input "abba"?',
        language: 'javascript',
        codeSnippet: `function lengthOfLongestSubstring(s) {\n  const lastSeen = new Map();\n  let left = 0;\n  let best = 0;\n  for (let right = 0; right < s.length; right++) {\n    const ch = s[right];\n    if (lastSeen.has(ch)) {\n      left = lastSeen.get(ch) + 1;\n    }\n    lastSeen.set(ch, right);\n    best = Math.max(best, right - left + 1);\n  }\n  return best;\n}`,
        options: [
          'left can jump backward when seeing an older duplicate like the second "a"; it must use Math.max(left, lastSeen.get(ch) + 1)',
          'lastSeen.set(ch, right) must happen before the if check',
          'best should initialize to 1 instead of 0',
          'The loop condition should be right < s.length - 1'
        ],
        correctOptionIndex: 0,
        explanation:
          'On index 3 ("a"), lastSeen.get("a") is 0, so left moves backward from 2 to 1 unless guarded with Math.max(left, lastSeen.get(ch) + 1).',
        points: 20,
        skillTag: 'Sliding Window'
      },
      {
        questionId: 'dsa-q3',
        kind: 'mcq',
        prompt:
          'You need O(1) average lookup, O(1) insert, and O(1) eviction of the least-recently used key in a backend rate-limiter cache. Which pair of structures is standard?',
        options: [
          'Hash Map + Doubly Linked List',
          'Binary Search Tree + Stack',
          'Adjacency List + Min-Heap',
          'Sorted Array + Queue'
        ],
        correctOptionIndex: 0,
        explanation:
          'A Hash Map gives O(1) key-to-node lookup while a Doubly Linked List supports O(1) node removal and move-to-head updates.',
        points: 20,
        skillTag: 'Hash Maps & Cache Design'
      },
      {
        questionId: 'dsa-q4',
        kind: 'code_task',
        prompt:
          'Implement twoSumIndices(nums, target) in O(n) time using a Map so it returns the pair of indices [i, j] whose values sum to target (or [] if none). Avoid nested O(n^2) loops.',
        language: 'typescript',
        starterCode: `export function twoSumIndices(nums: number[], target: number): number[] {\n  // TODO: track seen values in a Map<number, number>\n  return [];\n}`,
        testCases: [
          {
            label: 'Uses hash map lookup instead of nested loop',
            inputSummary: 'nums = [2, 7, 11, 15], target = 9',
            expectedOutput: '[0, 1]',
            requiredPatterns: ['new Map', 'target -', '.has(', '.get(', '.set('],
            forbiddenPatterns: ['re:for\\s*\\([^)]*\\)[^{]*\\{[^}]*for\\s*\\('],
            isHidden: false
          },
          {
            label: 'Returns matched pair of indices',
            inputSummary: 'nums = [3, 2, 4], target = 6',
            expectedOutput: '[1, 2]',
            requiredPatterns: ['return [', 'complement', 're:(seen|map|indexMap)'],
            forbiddenPatterns: [],
            isHidden: true
          }
        ],
        explanation:
          'Storing value -> index in a Map lets you look up (target - nums[i]) in O(1) average time per element.',
        points: 40,
        skillTag: 'Arrays & Hashing'
      }
    ]
  });

  // 2. Company Procedure & Requirement Assessments
  const northstarAssessment = await Assessment.create({
    title: 'Northstar Ledger: Backend API & Idempotency Procedure Round',
    slug: 'northstar-backend-procedure-v1',
    description:
      'Company-specific Round 1 screening aligned with Northstar Ledger engineering procedures: MongoDB duplicate protection, status code contracts, and safe error handling.',
    topic: 'Backend API & Data Integrity',
    assessmentType: 'company_procedure',
    companyId: northstar._id,
    createdByUserId: employer1._id,
    procedureContext:
      'Northstar Round 1 Procedure: Before technical pairing, candidates demonstrate familiarity with idempotent REST writes, Mongoose unique indexes, and explicit ownership authorization.',
    difficulty: 'intermediate',
    version: '1.0.0',
    durationMinutes: 25,
    passingPercentage: 65,
    published: true,
    questions: [
      {
        questionId: 'ns-q1',
        kind: 'mcq',
        prompt:
          'Under Northstar API standards, what HTTP status code and MongoDB guarantee should prevent a candidate or webhook from creating duplicate application/ledger records?',
        options: [
          '409 Conflict backed by a unique compound index in MongoDB',
          '200 OK with client-side localStorage deduplication only',
          '500 Internal Server Error with raw Mongoose stack trace',
          '404 Not Found after checking in React state'
        ],
        correctOptionIndex: 0,
        explanation:
          'Application-level checks alone have race conditions; a unique compound index enforces uniqueness atomically, and 409 Conflict communicates duplicate state cleanly.',
        points: 30,
        skillTag: 'MongoDB Indexing & REST'
      },
      {
        questionId: 'ns-q2',
        kind: 'code_debug_mcq',
        prompt:
          'Spot the authorization vulnerability in this Express controller from a junior PR review:',
        language: 'typescript',
        codeSnippet: `app.patch('/api/applications/:id/status', requireAuth, async (req, res) => {\n  const appDoc = await Application.findById(req.params.id);\n  appDoc.status = req.body.status;\n  await appDoc.save();\n  res.json({ data: appDoc });\n});`,
        options: [
          'Missing role check, missing company ownership check on appDoc.companyId, and no transition validation on req.body.status',
          'findById should be findOneAndDelete',
          'res.json should return status 201',
          'requireAuth should be removed for PATCH routes'
        ],
        correctOptionIndex: 0,
        explanation:
          'Any authenticated user (even another candidate or rival employer) could mutate arbitrary applications without ownership, role, and state-transition checks.',
        points: 35,
        skillTag: 'RBAC & Ownership Security'
      },
      {
        questionId: 'ns-q3',
        kind: 'code_task',
        prompt:
          'Complete the Northstar status transition guard so only allowed next states pass and invalid transitions throw an AppError(400, ...).',
        language: 'typescript',
        starterCode: `export function assertAllowedTransition(current: string, next: string, allowedMap: Record<string, string[]>) {\n  // TODO: verify current !== next and allowedMap[current]?.includes(next)\n}`,
        testCases: [
          {
            label: 'Validates allowed transition map and rejects invalid transitions',
            inputSummary: 'current="applied", next="offer"',
            expectedOutput: 'Throws AppError(400)',
            requiredPatterns: ['allowedMap[current]', '.includes(next)', 'throw new AppError'],
            forbiddenPatterns: ['return true'],
            isHidden: false
          }
        ],
        explanation:
          'Explicit transition tables prevent skipping workflow states (e.g., jumping straight from applied to offer without review).',
        points: 35,
        skillTag: 'State Machines'
      }
    ]
  });

  const kestrelAssessment = await Assessment.create({
    title: 'Kestrel Cloud: Frontend React & Async State Procedure',
    slug: 'kestrel-frontend-procedure-v1',
    description:
      'Company-specific screening covering React hook staleness, AbortController cancellation, and accessible form validation.',
    topic: 'React & TypeScript Frontend',
    assessmentType: 'company_procedure',
    companyId: kestrel._id,
    createdByUserId: employer2._id,
    procedureContext:
      'Kestrel Round 1 Procedure: Evaluates how candidates handle race conditions in search filters and maintain clean separation between server state and local UI state.',
    difficulty: 'foundational',
    version: '1.0.0',
    durationMinutes: 20,
    passingPercentage: 60,
    published: true,
    questions: [
      {
        questionId: 'kc-q1',
        kind: 'mcq',
        prompt:
          'When a user types quickly into an internship search bar, an older slow network request resolves after a newer fast request. How should a React hook or query layer prevent stale results?',
        options: [
          'Cancel superseded requests with AbortController or use query keys in TanStack Query',
          'Wrap fetch inside setTimeout(5000)',
          'Disable the search input after the first keystroke',
          'Store all responses in document.cookie'
        ],
        correctOptionIndex: 0,
        explanation:
          'AbortController or keyed queries (TanStack Query) ensure older responses never overwrite newer search results.',
        points: 50,
        skillTag: 'Async React & TanStack Query'
      },
      {
        questionId: 'kc-q2',
        kind: 'mcq',
        prompt:
          'Why should a verification badge never appear in the UI without an explanation tooltip or popover?',
        options: [
          'Because users need to know exactly what was reviewed (e.g. domain vs details) and what is not guaranteed',
          'Because CSS tooltips improve FPS',
          'Because React requires title attributes on every div',
          'To hide the date of review from candidates'
        ],
        correctOptionIndex: 0,
        explanation:
          'Transparent trust UI avoids misleading candidates into assuming a badge means a job is risk-free.',
        points: 50,
        skillTag: 'Product Trust & UI Standards'
      }
    ]
  });

  const inThirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const inFortyFiveDays = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);

  const [backendJob, frontendJob, dataJob, pendingJob] = await Job.create([
    {
      companyId: northstar._id,
      createdByUserId: employer1._id,
      title: 'Backend Engineering Intern (Node.js + MongoDB)',
      category: 'software_engineering',
      description:
        'Join the Northstar Ledger core API team to build type-safe REST endpoints in Node.js, Express, and TypeScript backed by MongoDB. You will implement Zod validation, design compound indexes, write integration tests with Vitest/Supertest, and pair with senior engineers on idempotent webhook processing. Nice to have: familiarity with Docker or Redis caching.',
      skills: ['TypeScript', 'Node.js', 'Express', 'MongoDB', 'REST APIs', 'Vitest'],
      location: 'Bengaluru, IN',
      workMode: 'hybrid',
      stipend: { amount: 35000, currency: 'INR', period: 'month', disclosed: true },
      durationWeeks: 16,
      deadline: inThirtyDays,
      applicationDestination: 'platform',
      status: 'approved',
      confirmedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      reviewedBy: admin._id,
      reviewedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      reviewNote: 'Stipend, deadline, and domain destination verified.',
      requiredAssessmentId: northstarAssessment._id,
      hiringProcedureSteps: [
        {
          stepOrder: 1,
          title: 'General DSA Codebase Screening',
          description: 'Complete the platform General DSA Codebase Assessment or submit Skill Passport.'
        },
        {
          stepOrder: 2,
          title: 'Northstar Procedure Assessment',
          description: 'Complete Northstar Backend API & Idempotency Round (25 mins).'
        },
        {
          stepOrder: 3,
          title: '45-min Engineering Pairing',
          description: 'Walk through an API endpoint review and schema tradeoff discussion.'
        }
      ]
    },
    {
      companyId: kestrel._id,
      createdByUserId: employer2._id,
      title: 'Frontend TypeScript Intern (React + Vite)',
      category: 'software_engineering',
      description:
        'Work with Kestrel Cloud Tools on accessible, responsive telemetry interfaces using React 18, TypeScript, Tailwind CSS, and TanStack Query. You will build filterable tables, loading skeletons, and keyboard-navigable forms while writing React Testing Library specs.',
      skills: ['React', 'TypeScript', 'Tailwind CSS', 'TanStack Query', 'REST APIs'],
      location: 'Remote (India)',
      workMode: 'remote',
      stipend: { amount: 28000, currency: 'INR', period: 'month', disclosed: true },
      durationWeeks: 12,
      deadline: inFortyFiveDays,
      applicationDestination: 'platform',
      status: 'approved',
      confirmedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      reviewedBy: admin._id,
      reviewedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      reviewNote: 'Remote listing and compensation confirmed.',
      requiredAssessmentId: kestrelAssessment._id,
      hiringProcedureSteps: [
        {
          stepOrder: 1,
          title: 'Kestrel Frontend Procedure Check',
          description: '20-minute async state & UI standards check.'
        },
        {
          stepOrder: 2,
          title: 'UI Component Review',
          description: 'Discuss a React data-fetching component with an engineer.'
        }
      ]
    },
    {
      companyId: northstar._id,
      createdByUserId: employer1._id,
      title: 'Data & Analytics Engineering Intern',
      category: 'data_science',
      description:
        'Help build financial data quality pipelines using Python, SQL, and MongoDB aggregations. Ideal for candidates who enjoy writing clean tests and documenting schema assumptions.',
      skills: ['Python', 'SQL', 'MongoDB', 'Data Structures & Algorithms'],
      location: 'Bengaluru, IN',
      workMode: 'onsite',
      stipend: { amount: 30000, currency: 'INR', period: 'month', disclosed: true },
      durationWeeks: 12,
      deadline: inThirtyDays,
      applicationDestination: 'external_company_domain',
      externalApplyUrl: 'https://northstarledger.example/apply/data-intern',
      status: 'reconfirmation_due',
      confirmedAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
      reviewedBy: admin._id,
      reviewedAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
      reviewNote: 'External link verified on northstarledger.example domain; freshness reconfirmation due.'
    },
    {
      companyId: banyan._id,
      createdByUserId: employer2._id,
      title: 'Embedded Telemetry Intern (Pending Review)',
      category: 'devops',
      description:
        'Build Python telemetry collectors and CI/CD test runners for autonomous warehouse carts.',
      skills: ['Python', 'Docker', 'CI/CD'],
      location: 'Hyderabad, IN',
      workMode: 'onsite',
      stipend: { amount: 22000, currency: 'INR', period: 'month', disclosed: true },
      durationWeeks: 12,
      deadline: inFortyFiveDays,
      applicationDestination: 'platform',
      status: 'pending_review'
    }
  ]);

  await Assessment.findByIdAndUpdate(northstarAssessment._id, { jobId: backendJob._id });
  await Assessment.findByIdAndUpdate(kestrelAssessment._id, { jobId: frontendJob._id });

  // Seed one completed General DSA attempt & private SkillRecord for demo candidate
  const sampleAttempt = await AssessmentAttempt.create({
    assessmentId: generalDsaAssessment._id,
    assessmentVersion: '1.0.0',
    userId: candidate._id,
    status: 'submitted',
    startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    expiresAt: new Date(Date.now() - 85 * 60 * 1000),
    completedAt: new Date(Date.now() - 95 * 60 * 1000),
    score: 80,
    maxScore: 100,
    percentage: 80,
    passed: true,
    answers: [
      { questionId: 'dsa-q1', selectedOptionIndex: 0 },
      { questionId: 'dsa-q2', selectedOptionIndex: 0 },
      { questionId: 'dsa-q3', selectedOptionIndex: 0 }
    ],
    questionResults: [
      {
        questionId: 'dsa-q1',
        skillTag: 'Binary Search',
        earnedPoints: 20,
        maxPoints: 20,
        passed: true,
        feedback: 'Correct.'
      },
      {
        questionId: 'dsa-q2',
        skillTag: 'Sliding Window',
        earnedPoints: 20,
        maxPoints: 20,
        passed: true,
        feedback: 'Correct.'
      },
      {
        questionId: 'dsa-q3',
        skillTag: 'Hash Maps & Cache Design',
        earnedPoints: 20,
        maxPoints: 20,
        passed: true,
        feedback: 'Correct.'
      },
      {
        questionId: 'dsa-q4',
        skillTag: 'Arrays & Hashing',
        earnedPoints: 20,
        maxPoints: 40,
        passed: false,
        feedback: 'Passed 1/2 checks.'
      }
    ]
  });

  await SkillRecord.create({
    userId: candidate._id,
    skill: 'Data Structures & Algorithms',
    category: 'general_dsa',
    sourceType: 'platform_assessment',
    score: 80,
    maxScore: 100,
    percentage: 80,
    evidenceId: sampleAttempt._id,
    assessmentId: generalDsaAssessment._id,
    assessmentVersion: '1.0.0',
    achievedAt: sampleAttempt.completedAt,
    visibility: 'private',
    validityNote: 'Scored 80% on General DSA Codebase Assessment (v1.0.0). Private by default.'
  });

  await Application.create({
    jobId: frontendJob._id,
    candidateId: candidate._id,
    companyId: kestrel._id,
    status: 'shortlisted',
    coverNote:
      'Built an accessible React + TanStack Query dashboard for our college placement tracker and solved the Kestrel async state patterns.',
    resumeLinkSnapshot: candidate.resumeLink,
    statusHistory: [
      {
        status: 'applied',
        changedByUserId: candidate._id,
        changedByRole: 'candidate',
        note: 'Application submitted by candidate.',
        changedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
      },
      {
        status: 'viewed',
        changedByUserId: employer2._id,
        changedByRole: 'employer',
        note: 'Reviewed portfolio links.',
        changedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        status: 'shortlisted',
        changedByUserId: employer2._id,
        changedByRole: 'employer',
        note: 'Shortlisted for Kestrel Frontend Procedure Check.',
        changedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      }
    ],
    appliedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
  });

  await VerificationReview.create([
    {
      targetType: 'company',
      companyId: northstar._id,
      evidenceType: 'domain_check',
      submittedNotes: 'DNS & official careers page verification.',
      status: 'company_details_reviewed',
      reviewerId: admin._id,
      reason: 'Domain ownership and recruiter contact channel verified.'
    },
    {
      targetType: 'job',
      companyId: northstar._id,
      jobId: backendJob._id,
      evidenceType: 'listing_details',
      status: 'approved',
      reviewerId: admin._id,
      reason: 'Stipend, deadline, and domain destination verified.'
    },
    {
      targetType: 'job',
      companyId: banyan._id,
      jobId: pendingJob._id,
      evidenceType: 'listing_details',
      submittedNotes: 'New listing awaiting reviewer check.',
      status: 'submitted'
    }
  ]);

  await Report.create({
    jobId: dataJob._id,
    companyId: northstar._id,
    reporterId: candidate._id,
    category: 'expired_listing',
    details: 'The listing confirmation date is over 3 weeks old; please verify if still open.',
    status: 'open'
  });

  await Notification.create({
    userId: candidate._id,
    type: 'application_status',
    title: 'Shortlisted by Kestrel Cloud Tools (Demo)',
    message: 'Your application for Frontend TypeScript Intern moved to "shortlisted".',
    link: '/candidate/applications'
  });

  logger.info('Demo seed completed successfully.', {
    candidateEmail: 'candidate@demo.careeros.local',
    employerEmail: 'employer@demo.careeros.local',
    reviewerEmail: 'reviewer@demo.careeros.local'
  });

  await disconnectDatabase();
}

seed().catch((err) => {
  logger.error('Seed failed', { message: err instanceof Error ? err.message : String(err) });
  process.exit(1);
});
