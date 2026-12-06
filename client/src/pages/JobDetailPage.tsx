import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Flag,
  Sparkles
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState, LoadingSkeleton } from '../components/StateBlocks';
import { TrustBadge } from '../components/TrustBadge';
import { useAuth } from '../features/auth/AuthContext';
import { ApiError, apiRequest } from '../lib/api';
import type { JobListing } from '../lib/types';

export function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [coverNote, setCoverNote] = useState('');
  const [sharedPassportToken, setSharedPassportToken] = useState('');
  const [applyError, setApplyError] = useState('');
  const [applySuccess, setApplySuccess] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportCategory, setReportCategory] = useState('misleading_details');
  const [reportDetails, setReportDetails] = useState('');
  const [reportMessage, setReportMessage] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['job', id],
    queryFn: () => apiRequest<{ job: JobListing }>(`/jobs/${id}`),
    enabled: Boolean(id)
  });

  const { data: passportData } = useQuery({
    queryKey: ['passport-mine'],
    queryFn: () =>
      apiRequest<{
        shareLinks: Array<{ _id: string; token: string; label: string; revokedAt?: string; expiresAt?: string }>;
      }>('/assessments/passport/mine'),
    enabled: user?.role === 'candidate'
  });

  const activeShareLinks = (passportData?.data.shareLinks || []).filter(
    (l) => !l.revokedAt && (!l.expiresAt || new Date(l.expiresAt) > new Date())
  );

  const saveMutation = useMutation({
    mutationFn: () => apiRequest(`/jobs/${id}/save`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['saved-jobs'] })
  });

  const applyMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/applications/jobs/${id}/apply`, {
        method: 'POST',
        body: JSON.stringify({
          coverNote: coverNote.trim() || undefined,
          sharedPassportToken: sharedPassportToken || undefined
        })
      }),
    onSuccess: () => {
      setApplyError('');
      setApplySuccess('Application submitted. Track status updates in your Applications tab.');
      queryClient.invalidateQueries({ queryKey: ['my-applications'] });
    },
    onError: (err) => {
      setApplyError(err instanceof ApiError ? err.message : 'Could not submit application.');
    }
  });

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest(`/trust/jobs/${id}/report`, {
        method: 'POST',
        body: JSON.stringify({ category: reportCategory, details: reportDetails })
      });
      setReportMessage(res.message || 'Report submitted.');
      setReportDetails('');
      setShowReport(false);
    } catch (err) {
      setReportMessage(err instanceof ApiError ? err.message : 'Could not submit report.');
    }
  };

  if (isLoading) return <LoadingSkeleton rows={3} />;
  if (isError || !data?.data.job) {
    return <ErrorState message={error instanceof Error ? error.message : 'Listing not found.'} />;
  }

  const job = data.data.job;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-8 space-y-6">
        <div className="card-surface p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold text-slate-900">{job.title}</h1>
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <Link
                  to={`/companies/${job.companyId?._id || job.companyId?.id}`}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  {job.companyId?.name}
                </Link>
                <span>·</span>
                <span>{job.location}</span>
                <span>·</span>
                <span className="capitalize">{job.workMode}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {user?.role === 'candidate' && (
                <button
                  type="button"
                  onClick={() => saveMutation.mutate()}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {saveMutation.isSuccess ? 'Saved' : 'Save'}
                </button>
              )}
              {user && (
                <button
                  type="button"
                  onClick={() => setShowReport((p) => !p)}
                  className="btn-secondary py-1.5 px-3 text-xs text-slate-600"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {job.companyId?.reviewStatus && (
              <TrustBadge kind="company" status={job.companyId.reviewStatus} />
            )}
            <TrustBadge
              kind="job"
              status={job.status}
              dateLabel={
                job.confirmedAt
                  ? `Confirmed ${new Date(job.confirmedAt).toLocaleDateString()}`
                  : undefined
              }
            />
          </div>

          {reportMessage && (
            <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              {reportMessage}
            </div>
          )}

          {showReport && (
            <form
              onSubmit={handleReportSubmit}
              className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 space-y-3"
            >
              <p className="text-xs font-semibold text-slate-900">
                Report a listing issue (your identity is kept private from employers)
              </p>
              <select
                value={reportCategory}
                onChange={(e) => setReportCategory(e.target.value)}
                className="input-field"
              >
                <option value="misleading_details">Misleading or inconsistent role details</option>
                <option value="expired_listing">Listing appears expired or filled</option>
                <option value="suspicious_external_link">Suspicious external link</option>
                <option value="unpaid_undisclosed">Undisclosed unpaid terms</option>
                <option value="other">Other</option>
              </select>
              <textarea
                rows={3}
                required
                minLength={10}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe what looks inaccurate or risky..."
                className="input-field"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReport(false)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary py-1.5 px-3 text-xs">
                  Submit report
                </button>
              </div>
            </form>
          )}

          <div className="border-t border-slate-100 pt-4">
            <h2 className="text-sm font-semibold text-slate-900">Role description</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700 leading-relaxed">
              {job.description}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">Required & listed skills</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {job.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded border border-slate-200 bg-[#F7F8F9] px-2.5 py-1 font-mono text-xs text-slate-800"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {job.hiringProcedureSteps && job.hiringProcedureSteps.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <h2 className="text-sm font-semibold text-slate-900">
                Company hiring procedure & assessment stages
              </h2>
              <ol className="mt-3 space-y-2.5">
                {job.hiringProcedureSteps.map((step) => (
                  <li
                    key={step.stepOrder}
                    className="flex gap-3 rounded-md border border-slate-200 bg-[#F7F8F9] p-3"
                  >
                    <span className="font-mono text-xs font-semibold text-[#0F4C5C] pt-0.5">
                      Round {step.stepOrder}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{step.title}</p>
                      <p className="text-xs text-slate-600">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>

      <aside className="lg:col-span-4 space-y-4">
        <div className="card-surface p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Application & readiness</h2>

          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Stipend</dt>
              <dd className="font-medium text-slate-900">
                {job.stipend.disclosed
                  ? `${job.stipend.currency} ${job.stipend.amount.toLocaleString()}/${job.stipend.period}`
                  : 'Undisclosed'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Duration</dt>
              <dd className="font-medium text-slate-900">{job.durationWeeks} weeks</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Deadline</dt>
              <dd className="font-medium text-slate-900">
                {new Date(job.deadline).toLocaleDateString()}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Destination</dt>
              <dd className="font-medium text-slate-900">
                {job.applicationDestination === 'platform'
                  ? 'CareerOS application'
                  : 'Disclosed external link'}
              </dd>
            </div>
          </dl>

          {job.requiredAssessmentId && (
            <div className="rounded-md border border-amber-200 bg-amber-50/70 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <ClipboardCheck className="h-4 w-4" />
                <span>Company Procedure Assessment</span>
              </div>
              <p className="text-xs text-amber-900/90 font-medium">
                {job.requiredAssessmentId.title}
              </p>
              <p className="text-[11px] text-amber-800">
                {job.requiredAssessmentId.durationMinutes} mins · Pass{' '}
                {job.requiredAssessmentId.passingPercentage || 60}% · v
                {job.requiredAssessmentId.version}
              </p>
              {user?.role === 'candidate' && (
                <Link
                  to={`/candidate/assessments?highlight=${job.requiredAssessmentId._id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C5C] hover:underline"
                >
                  Open assessment →
                </Link>
              )}
            </div>
          )}

          {user?.role === 'candidate' ? (
            <>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate('/candidate/analyzer', {
                      state: {
                        jobId: job._id,
                        jobTitle: job.title,
                        companyName: job.companyId?.name,
                        description: job.description
                      }
                    })
                  }
                  className="btn-secondary w-full text-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#0F4C5C]" />
                  Analyze role & build prep plan
                </button>
              </div>

              {applySuccess ? (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{applySuccess}</span>
                </div>
              ) : job.applicationDestination !== 'platform' && job.externalApplyUrl ? (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-600">
                    This employer receives applications on their disclosed external domain:
                  </p>
                  <a
                    href={job.externalApplyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary w-full text-xs"
                  >
                    Continue to company domain
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ) : (
                <div className="space-y-3 border-t border-slate-100 pt-3">
                  {applyError && <ErrorState message={applyError} />}
                  <div>
                    <label htmlFor="cover-note" className="block text-xs font-medium text-slate-700">
                      Short note to recruiter (optional)
                    </label>
                    <textarea
                      id="cover-note"
                      rows={3}
                      value={coverNote}
                      onChange={(e) => setCoverNote(e.target.value)}
                      placeholder="Highlight relevant project or assessment completion..."
                      className="input-field mt-1 text-xs"
                    />
                  </div>

                  {activeShareLinks.length > 0 && (
                    <div>
                      <label
                        htmlFor="passport-link"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Share Skill Passport link (optional)
                      </label>
                      <select
                        id="passport-link"
                        value={sharedPassportToken}
                        onChange={(e) => setSharedPassportToken(e.target.value)}
                        className="input-field mt-1 text-xs"
                      >
                        <option value="">Keep Skill Passport private</option>
                        {activeShareLinks.map((l) => (
                          <option key={l._id} value={l.token}>
                            {l.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => applyMutation.mutate()}
                    disabled={applyMutation.isPending || job.status === 'closed'}
                    className="btn-primary w-full"
                  >
                    {applyMutation.isPending ? 'Submitting...' : 'Submit application'}
                  </button>
                </div>
              )}
            </>
          ) : !user ? (
            <Link to="/login" className="btn-primary w-full text-center">
              Sign in as candidate to apply
            </Link>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
