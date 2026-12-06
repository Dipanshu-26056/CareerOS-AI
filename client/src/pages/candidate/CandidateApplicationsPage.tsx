import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog, EmptyState, ErrorState, LoadingSkeleton } from '../../components/StateBlocks';
import { StatusPill } from '../../components/StatusPill';
import { apiRequest } from '../../lib/api';
import type { ApplicationRecord } from '../../lib/types';

export function CandidateApplicationsPage() {
  const queryClient = useQueryClient();
  const [withdrawId, setWithdrawId] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => apiRequest<{ applications: ApplicationRecord[] }>('/applications/me')
  });

  const withdrawMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/applications/me/${id}/withdraw`, { method: 'PATCH' }),
    onSuccess: () => {
      setWithdrawId(null);
      queryClient.invalidateQueries({ queryKey: ['my-applications'] });
    }
  });

  const applications = data?.data.applications || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Applications &amp; Status Timeline</h1>
        <p className="mt-1 text-sm text-slate-600">
          Every employer status update records a timestamp and reviewer note.
        </p>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={3} />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : 'Failed to load applications.'} />
      ) : applications.length === 0 ? (
        <EmptyState
          title="No applications yet"
          description="Find reviewed internships and submit an application to track your progress here."
          action={
            <Link to="/jobs" className="btn-primary">
              Browse internships
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const canWithdraw = !['rejected', 'withdrawn', 'offer'].includes(app.status);
            return (
              <div key={app._id} className="card-surface p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link
                      to={`/jobs/${app.jobId?._id}`}
                      className="text-lg font-semibold text-slate-900 hover:text-[#0F4C5C]"
                    >
                      {app.jobId?.title}
                    </Link>
                    <p className="text-sm text-slate-600">
                      {app.jobId?.companyId?.name} · Applied{' '}
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={app.status} />
                    {canWithdraw && (
                      <button
                        type="button"
                        onClick={() => setWithdrawId(app._id)}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>

                {app.sharedPassportToken && (
                  <p className="text-xs text-[#0F4C5C]">
                    Skill Passport link attached:{' '}
                    <Link
                      to={`/passport/shared/${app.sharedPassportToken}`}
                      className="font-mono underline"
                    >
                      Preview shared view
                    </Link>
                  </p>
                )}

                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-700 mb-2">Status history</p>
                  <ol className="space-y-2">
                    {app.statusHistory.map((entry, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-xs">
                        <span className="font-mono text-slate-400 shrink-0">
                          {new Date(entry.changedAt).toLocaleDateString()}
                        </span>
                        <StatusPill status={entry.status} />
                        <span className="text-slate-600">{entry.note}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(withdrawId)}
        title="Withdraw application?"
        description="Withdrawing marks this application as closed by you and cannot be undone."
        confirmLabel="Withdraw application"
        danger
        loading={withdrawMutation.isPending}
        onCancel={() => setWithdrawId(null)}
        onConfirm={() => withdrawId && withdrawMutation.mutate(withdrawId)}
      />
    </div>
  );
}
