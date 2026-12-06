# API Contract Reference

All responses use standard JSON envelopes:

- **Success**: `{ "data": { ... }, "message": "Optional message" }`
- **Error**: `{ "error": { "code": "ERROR_CODE", "message": "Human readable message", "details": ... } }`

## Key Endpoints

| Method & Route | Access | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Health & MongoDB state check |
| `POST /api/auth/register` | Public (rate limited) | Create candidate or employer account |
| `POST /api/auth/login` | Public (rate limited) | Authenticate and set HttpOnly cookie |
| `POST /api/auth/logout` | Authenticated | Clear auth cookie |
| `GET /api/auth/me` | Authenticated | Current safe user profile |
| `PATCH /api/me` / `DELETE /api/me` | Authenticated | Update profile or deactivate/clear personal data |
| `GET /api/me/notifications` | Authenticated | List in-app notifications |
| `GET /api/jobs` / `GET /api/jobs/:id` | Public | Search/read approved listings |
| `POST /api/jobs` / `PATCH /api/jobs/:id` | Employer (owner) | Create pending/draft listing or edit |
| `POST /api/jobs/:id/reconfirm` | Employer (owner) | Refresh listing confirmation date |
| `POST /api/applications/jobs/:id/apply` | Candidate | Apply to approved job (duplicate-safe) |
| `GET /api/applications/me` | Candidate | Candidate applications & timeline |
| `GET /api/applications/employer/jobs/:jobId` | Employer (owner) | View applicants + explicitly shared Skill Passport |
| `PATCH /api/applications/:id/status` | Employer (owner) | Transition status & record audit trail |
| `POST /api/companies/:id/verification` | Employer (owner) | Submit verification evidence |
| `POST /api/trust/jobs/:id/report` | Authenticated | Report a listing privately |
| `GET /api/trust/admin/queue` | Admin | Pending companies, listings, open reports |
| `POST /api/trust/admin/companies/:id/review` | Admin | Record company verification decision |
| `POST /api/trust/admin/jobs/:id/review` | Admin | Approve/reject listing |
| `POST /api/ai/job-analysis` | Authenticated (rate limited) | Extract structured role breakdown |
| `POST /api/ai/prep-plans` | Candidate (rate limited) | Create personalized skill-gap prep plan |
| `POST /api/ai/interviews` | Candidate (rate limited) | Start text mock interview |
| `POST /api/ai/interviews/:id/turns` | Session owner | Evaluate answer & generate follow-up |
| `GET /api/assessments` | Authenticated | List General DSA & Company Procedure assessments |
| `POST /api/assessments` | Employer / Admin | Create Company Procedure (or admin General DSA) assessment |
| `POST /api/assessments/:id/attempts` | Candidate | Start timed attempt (answers stripped) |
| `POST /api/assessments/attempts/:attemptId/submit` | Attempt owner | Server-side scoring |
| `POST /api/assessments/attempts/:attemptId/publish-to-passport` | Attempt owner | Save to private Skill Passport |
| `POST /api/assessments/passport/share-links` | Candidate | Create revocable expiring share link |
| `GET /api/assessments/passport/shared/:token` | Public | View active shared Skill Passport |
