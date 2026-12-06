# CareerOS AI

An internship marketplace, preparation workspace, and evidence-backed skill system built on the MERN + TypeScript stack.

## Problem and target users

Early-career candidates often struggle to tell active, legitimate internships apart from stale or misleading listings, and lack a connected workflow linking role requirements to preparation and skill evidence.

- **Candidates**: discover reviewed internships, analyze job descriptions, follow editable prep plans, complete a General DSA Codebase Assessment plus Company Procedure Assessments, practice text mock interviews, and control a private-by-default Skill Passport.
- **Employers / Recruiters**: create company profiles, submit domain/identity verification evidence, publish structured listings, build company-specific procedure assessments, and review applicants.
- **Trust Reviewers (Admin)**: inspect pending companies, listings, and user reports with recorded reasons and audit history.

## Key features

1. **Opportunity Marketplace**: Search, category/work-mode filtering, pagination, listing deadlines, external vs on-platform destination disclosure, and freshness confirmation dates.
2. **Trust & Verification System**: Explicit labels (`company_details_reviewed`, `identity_reviewed`, `review_pending`, `reconfirmation_due`) with interactive explanations of what each label means and does not guarantee. New listings cannot appear publicly until reviewed.
3. **Application Tracker & Recruiter Workspace**: Duplicate application prevention via compound unique index (`jobId + candidateId`), explicit state machine transitions, audit history, and in-app notifications.
4. **AI Role Analyzer, Prep Plan & Text Mock Interview**: Server-side AI wrapper with prompt-injection defenses, Zod schema validation, and deterministic structured fallback when no external API key is configured.
5. **Two-Stage Assessment Engine**:
   - **General DSA Codebase Assessment**: Foundational DSA debugging, complexity reasoning, and deterministic code-task evaluation.
   - **Company Procedure & Requirement Assessments**: Employer-created rounds aligned with a specific company's hiring procedure and linked job listing.
6. **Candidate-Controlled Skill Passport**: Private by default; candidates preview what a share link reveals and create revocable, expiring links.

## Architecture diagram

```text
Browser (React + TypeScript + Vite + Tailwind + TanStack Query)
   |
   | HTTPS / JSON REST API (HttpOnly JWT Cookie)
   v
Node.js + Express Modular Monolith (server/src)
   |-- auth/        (bcryptjs, JWT HttpOnly cookies, rate limiting)
   |-- users/       (profiles, notifications, account deletion)
   |-- companies/   (company profiles & verification submission)
   |-- jobs/        (listings, search, saved jobs, freshness reconfirmation)
   |-- applications/(duplicate-safe apply, status transitions, notifications)
   |-- trust/       (admin review queue, reports, audit logs)
   |-- ai/          (job analyzer, prep plans, text mock interviews)
   |-- assessments/ (general DSA + company procedure rounds, Skill Passport)
   v
MongoDB Atlas / Local MongoDB (Mongoose schemas & indexes)
```

## Tech stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, Lucide Icons
- **Backend**: Node.js, Express, TypeScript, Mongoose, Zod, bcryptjs, jsonwebtoken, Helmet, express-rate-limit
- **Testing**: Vitest, Supertest, React Testing Library

## Local setup

1. Install dependencies across root, server, and client:
   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```
2. Configure environment files:
   - Copy `server/.env.example` to `server/.env` and set your `MONGODB_URI` (MongoDB Atlas or local MongoDB) and `JWT_SECRET`.
   - Copy `client/.env.example` to `client/.env` (optional when using Vite proxy in dev).
3. Seed fictional demo data (companies, jobs, General DSA assessment, Company Procedure assessments, demo accounts):
   ```bash
   npm run seed
   ```
4. Start both API and frontend in development:
   ```bash
   npm run dev
   ```
   Frontend runs on `http://localhost:5173`, API runs on `http://localhost:5000`.

## Environment variables (names only; no secrets)

### `server/.env`
- `NODE_ENV`
- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `COOKIE_NAME`
- `CLIENT_ORIGIN`
- `AI_PROVIDER`
- `OPENAI_API_KEY` (optional; falls back to deterministic local analyzer when omitted)
- `OPENAI_MODEL`
- `AI_BASE_URL`

### `client/.env`
- `VITE_API_URL` (optional; defaults to `/api` via Vite proxy)

## API overview

See [docs/api.md](docs/api.md) for the full endpoint contract and response envelopes.

## Data model

See [docs/architecture.md](docs/architecture.md) for collection relationships and indexes.

## Security and privacy decisions

- **HttpOnly SameSite cookies**: Auth tokens are stored in `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production), never in `localStorage`.
- **RBAC & ownership**: Every protected route verifies both user role and resource ownership (`candidateId`, `ownerUserId`, `companyId`).
- **Assessment integrity**: Hidden test cases, correct MCQ option indexes, and explanations are stripped from candidate attempt payloads and scored strictly server-side.
- **No unsafe code execution**: Arbitrary user-submitted code is never `eval`ed on the Express server; `code_task` questions use deterministic server-side pattern & anti-pattern test checks.
- **Private Skill Passport**: Skill records default to `private`; employers see Skill Passport records only when a candidate attaches an active, non-revoked share token.
- **Reporter privacy**: `reporterId` on listing reports is never returned to employers.

## AI behavior and evaluation

- Pasted job descriptions are fenced inside `<untrusted_input>` boundaries with prompt-injection detection.
- All LLM responses are validated with Zod schemas before reaching the client.
- See [docs/ai-evaluation-set.md](docs/ai-evaluation-set.md) for prompt test cases.

## Testing

Run server unit/API tests and client component tests:
```bash
npm test
```

Run TypeScript checks and production builds:
```bash
npm run lint
npm run build
```

## Known limitations

- Arbitrary user code execution in isolated containers (Docker/Firecracker sandbox) is deferred to v2; current `code_task` evaluation uses deterministic static test checks on preconfigured DSA/procedure tasks.
- Email notifications and voice mock interviews are out of MVP scope; notifications are currently in-app.
- When `OPENAI_API_KEY` is omitted, AI endpoints run a deterministic local analyzer/interviewer for reproducible offline testing.

## Roadmap

- Isolated multi-language code execution sandbox for live DSA submissions
- Automated listing expiry & reconfirmation reminders
- Saved job search alerts and employer team permissions
