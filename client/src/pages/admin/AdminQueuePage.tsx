import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/StateBlocks';
import { TrustBadge } from '../../components/TrustBadge';
import { ApiError, apiRequest } from '../../lib/api';
import type { CompanyReviewStatus, JobStatus } from '../../lib/types';

interface QueueResponse {
  pendingCompanies: Array<{
    _id: string;
    name: string;
    domain: string;
    website: string;
    contactEmail: string;
    reviewStatus: CompanyReviewStatus;
    evidenceSummary?: string;
  }>;
  pendingJobs: Array<{
    _id: string;
    title: string;
    location: string;
    status: JobStatus;
    companyId?: { name: string; domain: string };
    deadline: string;
  }>;
  openReports: Array<{
    _id: string;
    category: string;
    details: string;
    status: string;
    jobId?: { _id: string; title: string };
    companyId?: { name: string };
  }>;
  recentReviews: Array<{
    _id: string;
    targetType: string;
    status: string;
    reason?: string;
    createdAt: string;
    companyId?: { name: string };
    jobId?: { title: string };
    reviewerId?: { name: string };
  }>;
}

export function AdminQueuePage() {
  const queryClient = useQueryClient();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-queue'],
    queryFn: () => apiRequest<QueueResponse>('/trust/admin/queue')
  });

  const reviewCompany = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: string; reason: string }) =>
      apiRequest(`/trust/admin/companies/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ status, reason, evidenceType: 'domain_check' })
      }),
    onSuccess: () => {
      setError('');
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Review failed.')
  });

  const reviewJob = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: string; reason: string }) =>
      apiRequest(`/trust/admin/jobs/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ status, reason })
      }),
    onSuccess: () => {
      setError('');
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Listing review failed.')
  });

  const resolveReport = useMutation({
    mutationFn: ({
      id,
      status,
      resolutionNote,
      closeListing
    }: {
      id: string;
      status: string;
      resolutionNote: string;
      closeListing?: boolean;
    }) =>
      apiRequest(`/trust/admin/reports/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, resolutionNote, closeListing })
      }),
    onSuccess: () => {
      setError('');
      queryClient.invalidateQueries({ queryKey: ['admin-queue'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Report update failed.')
  });

  if (isLoading) return <LoadingSkeleton rows={4} />;
  const queue = data?.data;
  if (!queue) return <ErrorState message="Could not load review queue." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Trust &amp; Verification Review Queue</h1>
        <p className="mt-1 text-sm text-slate-600">
          Every decision records reviewer identity, timestamp, and reason. Reporter identities stay
          confidential.
        </p>
      </div>

      {error && <ErrorState message={error} />}

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#0F4C5C]" />
          Pending companies ({queue.pendingCompanies.length})
        </h2>
        {queue.pendingCompanies.length === 0 ? (
          <EmptyState
            title="No pending company reviews"
            description="All submitted company profiles have been triaged."
          />
        ) : (
          <div className="space-y-3">
            {queue.pendingCompanies.map((comp) => (
              <div key={comp._id} className="card-surface p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{comp.name}</p>
                    <p className="font-mono text-xs text-slate-600">
                      {comp.domain} · {comp.contactEmail}
                    </p>
                  </div>
                  <TrustBadge kind="company" status={comp.reviewStatus} />
                </div>
                {comp.evidenceSummary && (
                  <p className="text-xs text-slate-700 bg-[#F7F8F9] rounded p-2.5 border border-slate-200/70">
                    Evidence: {comp.evidenceSummary}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={reasons[comp._id] || ''}
                    onChange={(e) => setReasons((p) => ({ ...p, [comp._id]: e.target.value }))}
                    placeholder="Record reviewer reason (required)..."
                    className="input-field max-w-md text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      reviewCompany.mutate({
                        id: comp._id,
                        status: 'company_details_reviewed',
                        reason: reasons[comp._id] || 'Domain and recruiter contact channel verified.'
                      })
                    }
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    Mark details reviewed
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      reviewCompany.mutate({
                        id: comp._id,
                        status: 'more_info_requested',
                        reason: reasons[comp._id] || 'Please provide official recruiter verification.'
                      })
                    }
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Request more info
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      reviewCompany.mutate({
                        id: comp._id,
                        status: 'rejected',
                        reason: reasons[comp._id] || 'Could not confirm domain ownership.'
                      })
                    }
                    className="btn-danger py-1.5 px-3 text-xs"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Pending &amp; due listings ({queue.pendingJobs.length})
        </h2>
        {queue.pendingJobs.length === 0 ? (
          <EmptyState
            title="No pending job listings"
            description="All submitted listings have been reviewed."
          />
        ) : (
          <div className="space-y-3">
            {queue.pendingJobs.map((job) => (
              <div key={job._id} className="card-surface p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{job.title}</p>
                    <p className="text-xs text-slate-600">
                      {job.companyId?.name} ({job.companyId?.domain}) · {job.location} · Deadline{' '}
                      {new Date(job.deadline).toLocaleDateString()}
                    </p>
                  </div>
                  <TrustBadge kind="job" status={job.status} />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={reasons[job._id] || ''}
                    onChange={(e) => setReasons((p) => ({ ...p, [job._id]: e.target.value }))}
                    placeholder="Record listing review reason..."
                    className="input-field max-w-md text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      reviewJob.mutate({
                        id: job._id,
                        status: 'approved',
                        reason: reasons[job._id] || 'Role, stipend, and destination details verified.'
                      })
                    }
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    Approve listing
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      reviewJob.mutate({
                        id: job._id,
                        status: 'rejected',
                        reason: reasons[job._id] || 'Insufficient or inconsistent role details.'
                      })
                    }
                    className="btn-danger py-1.5 px-3 text-xs"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-700" />
          Open user reports ({queue.openReports.length})
        </h2>
        {queue.openReports.length === 0 ? (
          <EmptyState title="No open reports" description="Moderation queue is clear." />
        ) : (
          <div className="space-y-3">
            {queue.openReports.map((rep) => (
              <div key={rep._id} className="card-surface p-5 space-y-3">
                <div className="flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {rep.jobId?.title} · {rep.companyId?.name}
                    </p>
                    <p className="font-mono text-xs text-amber-800">{rep.category}</p>
                  </div>
                  <span className="font-mono text-xs text-slate-500">{rep.status}</span>
                </div>
                <p className="text-xs text-slate-700">{rep.details}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={reasons[rep._id] || ''}
                    onChange={(e) => setReasons((p) => ({ ...p, [rep._id]: e.target.value }))}
                    placeholder="Resolution note..."
                    className="input-field max-w-md text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      resolveReport.mutate({
                        id: rep._id,
                        status: 'resolved_action_taken',
                        resolutionNote: reasons[rep._id] || 'Listing closed after review.',
                        closeListing: true
                      })
                    }
                    className="btn-danger py-1.5 px-3 text-xs"
                  >
                    Resolve &amp; close listing
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      resolveReport.mutate({
                        id: rep._id,
                        status: 'dismissed',
                        resolutionNote: reasons[rep._id] || 'Reviewed; listing details remain accurate.'
                      })
                    }
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Dismiss report
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {queue.recentReviews.length > 0 && (
        <section className="card-surface p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Recent review audit log</h2>
          <div className="divide-y divide-slate-100 text-xs">
            {queue.recentReviews.map((rev) => (
              <div key={rev._id} className="py-2 flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-semibold text-slate-800">
                    {rev.companyId?.name} {rev.jobId ? `· ${rev.jobId.title}` : ''}
                  </span>{' '}
                  <span className="font-mono text-[#0F4C5C]">[{rev.status}]</span>
                  {rev.reason && <span className="text-slate-600"> — {rev.reason}</span>}
                </div>
                <span className="font-mono text-slate-400">
                  {rev.reviewerId?.name || 'System'} · {new Date(rev.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
