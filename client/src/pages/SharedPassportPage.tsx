import { useQuery } from '@tanstack/react-query';
import { Award, ShieldAlert } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { ErrorState, LoadingSkeleton } from '../components/StateBlocks';
import { StatusPill } from '../components/StatusPill';
import { apiRequest } from '../lib/api';
import type { SkillRecordItem } from '../lib/types';

export function SharedPassportPage() {
  const { token } = useParams<{ token: string }>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shared-passport', token],
    queryFn: () =>
      apiRequest<{
        passport: {
          label: string;
          createdAt: string;
          expiresAt?: string;
          candidateSummary?: { name: string; skills: string[]; education?: { institution?: string; degree?: string } } | null;
          records: SkillRecordItem[];
          disclaimer: string;
        };
      }>(`/assessments/passport/shared/${token}`),
    enabled: Boolean(token)
  });

  if (isLoading) return <LoadingSkeleton rows={3} />;
  if (isError || !data?.data.passport) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : 'This shared Skill Passport link is invalid, expired, or revoked.'
          }
        />
      </div>
    );
  }

  const { passport } = data.data;

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      <div className="card-surface p-6 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#0F4C5C]">
              Shared Skill Passport View
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">{passport.label}</h1>
            {passport.candidateSummary && (
              <p className="mt-1 text-sm text-slate-700">
                Candidate: <strong>{passport.candidateSummary.name}</strong>
                {passport.candidateSummary.education?.institution
                  ? ` · ${passport.candidateSummary.education.institution}`
                  : ''}
              </p>
            )}
          </div>
          {passport.expiresAt && (
            <span className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-600">
              Expires {new Date(passport.expiresAt).toLocaleDateString()}
            </span>
          )}
        </div>

        <div className="rounded-md border border-slate-200 bg-[#F7F8F9] p-3 text-xs text-slate-600 flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" />
          <span>{passport.disclaimer}</span>
        </div>
      </div>

      <div className="space-y-3">
        {passport.records.map((rec) => (
          <div key={rec._id} className="card-surface p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Award className="h-4 w-4 text-[#0F4C5C]" />
                <span className="font-semibold text-slate-900">{rec.skill}</span>
                <StatusPill status={rec.category} />
              </div>
              <p className="text-xs text-slate-600">
                {rec.assessmentId?.title || 'Assessment'} ·{' '}
                <span className="font-mono">v{rec.assessmentVersion}</span> · Completed{' '}
                {new Date(rec.achievedAt).toLocaleDateString()}
                {rec.companyId ? ` · Issued for ${rec.companyId.name}` : ''}
              </p>
              <p className="text-xs text-slate-500">{rec.validityNote}</p>
            </div>
            {rec.percentage !== undefined && (
              <div className="text-left sm:text-right shrink-0">
                <p className="font-mono text-xl font-bold text-[#0F4C5C]">{rec.percentage}%</p>
                <p className="font-mono text-xs text-slate-500">
                  {rec.score}/{rec.maxScore} pts
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
