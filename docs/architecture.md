# Architecture & Data Model

## Modular Monolith Structure

The backend (`server/src`) is organized by domain module under `modules/`:

- `auth`: Registration, login, logout, session verification (`/api/auth/*`)
- `users`: Candidate profile updates, account deletion, in-app notifications (`/api/me/*`)
- `companies`: Company profile management and verification submissions (`/api/companies/*`)
- `jobs`: Public marketplace search, employer listing CRUD, freshness reconfirmation, saved jobs (`/api/jobs/*`)
- `applications`: Candidate applications, withdrawal, employer applicant review, audited status transitions (`/api/applications/*`)
- `trust`: Listing reports, admin review queue, company/job decisions, report moderation (`/api/trust/*`)
- `ai`: Job-description analyzer, personalized prep plans, text mock interviews (`/api/ai/*`)
- `assessments`: Dual assessment engine (`general_dsa` + `company_procedure`), timed attempts, server-side scoring, Skill Passport & revocable share links (`/api/assessments/*`)

## Key Database Collections & Indexes

| Collection | Key Indexes | Purpose |
| --- | --- | --- |
| `users` | `email` (unique) | Account credentials (`passwordHash` hidden by default), role, skills |
| `companies` | `ownerUserId`, `reviewStatus` | Employer organization profile & verification state |
| `jobs` | `status + deadline`, text index | Internship postings, hiring procedure steps, linked company assessment |
| `applications` | `jobId + candidateId` (unique compound) | Prevents duplicate applications; stores `statusHistory[]` |
| `savedjobs` | `userId + jobId` (unique compound) | Candidate bookmarks |
| `verificationreviews` | `companyId`, `createdAt` | Immutable log of review decisions |
| `reports` | `jobId`, `status` | User reports (private `reporterId`) |
| `assessments` | `slug + version` (unique), `assessmentType` | General DSA & Company Procedure assessments |
| `assessmentattempts` | `userId + assessmentId` | Timed attempts & server-scored results |
| `skillrecords` | `userId + evidenceId` | Candidate-controlled Skill Passport entries |
| `passportsharelinks` | `token` (unique) | Revocable, expiring shareable Passport URLs |
| `prepplans` | `userId` | Saved editable preparation checklists |
| `interviewsessions` | `userId` | Multi-turn rubric-scored text mock interviews |
