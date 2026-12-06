import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/StateBlocks';
import { StatusPill } from '../../components/StatusPill';
import { ApiError, apiRequest } from '../../lib/api';
import type { ApplicationRecord, JobListing } from '../../lib/types';

export function EmployerApplicantsPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['job-applicants', jobId],
    queryFn: () =>
      apiRequest<{ job: JobListing; applications: ApplicationRecord[] }>(
        `/applications/employer/jobs/${jobId}`
      ),
    enabled: Boolean(jobId)
  });

  const statusMutation = useMutation({
    mutationFn: ({ appId, status, note }: { appId: string; status: string; note?: string }) =>
      apiRequest(`/applications/${appId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note })
      }),
    onSuccess: () => {
      setError('');
      queryClient.invalidateQueries({ queryKey: ['job-applicants', jobId] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Status update failed.')
  });

  if (isLoading) return <LoadingSkeleton rows={3} />;
  if (isError || !data?.data) {
    return <ErrorState message="Could not load applicants for this listing." />;
  }

  const { job, applications } = data.data;

  const allowedNextMap: Record<string, string[]> = {
    applied: ['viewed', 'shortlisted', 'rejected'],
    viewed: ['shortlisted', 'interview', 'rejected'],
    shortlisted: ['interview', 'offer', 'rejected'],
    interview: ['offer', 'rejected'],
    offer: [],
    rejected: [],
    withdrawn: []
  };

  return (
    <div className="space-y-6">
      <div>
        <Link to="/employer/jobs" className="text-xs font-medium text-[#0F4C5C] hover:underline">
          ← Back to listings
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Applicants · {job.title}</h1>
        <p className="text-sm text-slate-600">
          Only information explicitly submitted or shared via a Skill Passport link is visible.
        </p>
      </div>

      {error && <ErrorState message={error} />}

      {applications.length === 0 ? (
        <EmptyState
          title="No applicants yet"
          description="Candidates who apply to this approved listing will appear here."
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const candidate = app.candidateId;
            const nextOptions = allowedNextMap[app.status] || [];
            return (
              <div key={app._id} className="card-surface p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">{candidate?.name}</h2>
                    <p className="text-xs text-slate-500">
                      {candidate?.email} · Applied {new Date(app.appliedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <StatusPill status={app.status} />
                </div>

                {app.coverNote && (
                  <p className="rounded bg-[#F7F8F9] p-3 text-xs text-slate-700 border border-slate-200/80">
                    {app.coverNote}
                  </p>
                )}

                {candidate?.skills && candidate.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.skills.map((s) => (
                      <span
                        key={s}
                        className="rounded border border-slate-200 px-2 py-0.5 font-mono text-[11px] text-slate-700"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                )}

                {app.sharedSkillRecords && app.sharedSkillRecords.length > 0 && (
                  <div className="rounded-md border border-[#BBD8DF] bg-[#EFF6F7]/50 p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-[#0F4C5C] flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5" />
                      Shared Skill Passport evidence
                    </p>
                    {app.sharedSkillRecords.map((rec) => (
                      <p key={rec._id} className="text-xs text-slate-700">
                        {rec.skill}: <strong>{rec.percentage}%</strong> (v{rec.assessmentVersion})
                      </p>
                    ))}
                  </div>
                )}

                {nextOptions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <input
                      type="text"
                      value={notes[app._id] || ''}
                      onChange={(e) => setNotes((p) => ({ ...p, [app._id]: e.target.value }))}
                      placeholder="Short note for audit trail / candidate..."
                      className="input-field max-w-xs text-xs"
                    />
                    {nextOptions.map((nextSt) => (
                      <button
                        key={nextSt}
                        type="button"
                        onClick={() =>
                          statusMutation.mutate({
                            appId: app._id,
                            status: nextSt,
                            note: notes[app._id]
                          })
                        }
                        className={
                          nextSt === 'rejected'
                            ? 'btn-secondary py-1.5 px-3 text-xs text-red-700'
                            : 'btn-primary py-1.5 px-3 text-xs capitalize'
                        }
                      >
                        Move to {nextSt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
