import { useQuery } from '@tanstack/react-query';
import { Globe, MapPin } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/StateBlocks';
import { TrustBadge } from '../components/TrustBadge';
import { apiRequest } from '../lib/api';
import type { CompanySummary, JobListing } from '../lib/types';

export function CompanyProfilePage() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['company', id],
    queryFn: () =>
      apiRequest<{ company: CompanySummary; activeJobs: JobListing[] }>(`/companies/${id}`),
    enabled: Boolean(id)
  });

  if (isLoading) return <LoadingSkeleton rows={3} />;
  if (isError || !data?.data.company) {
    return <ErrorState message={error instanceof Error ? error.message : 'Company not found.'} />;
  }

  const { company, activeJobs } = data.data;

  return (
    <div className="space-y-6">
      <div className="card-surface p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{company.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {company.location}
              </span>
              {company.industry && <span>· {company.industry}</span>}
              {company.size && <span>· {company.size} employees</span>}
            </div>
          </div>
          <TrustBadge
            kind="company"
            status={company.reviewStatus}
            dateLabel={
              company.reviewedAt ? new Date(company.reviewedAt).toLocaleDateString() : undefined
            }
          />
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{company.description}</p>

        <div className="flex items-center gap-4 text-xs text-slate-600 border-t border-slate-100 pt-3">
          <a
            href={company.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#0F4C5C] hover:underline"
          >
            <Globe className="h-3.5 w-3.5" />
            {company.domain}
          </a>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Active reviewed listings ({activeJobs.length})
        </h2>
        {activeJobs.length === 0 ? (
          <EmptyState
            title="No active listings right now"
            description="This organization currently has no approved open internships."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {activeJobs.map((job) => (
              <Link
                key={job._id}
                to={`/jobs/${job._id}`}
                className="card-surface p-4 hover:border-[#0F4C5C] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-slate-900">{job.title}</p>
                  <TrustBadge kind="job" status={job.status} />
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  {job.location} · {job.workMode} · Deadline{' '}
                  {new Date(job.deadline).toLocaleDateString()}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
