import { useQuery } from '@tanstack/react-query';
import { Calendar, ClipboardCheck, MapPin, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/StateBlocks';
import { TrustBadge } from '../components/TrustBadge';
import { apiRequest } from '../lib/api';
import type { JobListing } from '../lib/types';

export function JobsPage() {
  const [q, setQ] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);

  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (workMode) params.set('workMode', workMode);
  if (category !== 'all') params.set('category', category);
  params.set('page', String(page));

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['jobs', q, workMode, category, page],
    queryFn: () =>
      apiRequest<{
        jobs: JobListing[];
        pagination: { page: number; total: number; totalPages: number };
      }>(`/jobs?${params.toString()}`)
  });

  const jobs = data?.data.jobs || [];
  const pagination = data?.data.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Reviewed Internship Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Only listings that passed initial reviewer inspection appear here. Click any badge to
            read what was checked.
          </p>
        </div>
      </div>

      <div className="card-surface p-4 grid gap-3 sm:grid-cols-12">
        <div className="sm:col-span-6 relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            aria-label="Search internships"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search role title, skill (e.g. TypeScript, MongoDB)..."
            className="input-field pl-9"
          />
        </div>

        <div className="sm:col-span-3">
          <select
            aria-label="Category filter"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">All categories</option>
            <option value="software_engineering">Software Engineering</option>
            <option value="data_science">Data Science</option>
            <option value="devops">DevOps / Infra</option>
            <option value="product">Product</option>
            <option value="design">Design</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            aria-label="Work mode filter"
            value={workMode}
            onChange={(e) => {
              setWorkMode(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="">All work modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">Onsite</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Failed to load listings.'}
          onRetry={() => refetch()}
        />
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No matching reviewed internships"
          description="Try clearing your filters or search keywords."
          action={
            <button
              type="button"
              onClick={() => {
                setQ('');
                setWorkMode('');
                setCategory('all');
                setPage(1);
              }}
              className="btn-secondary"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <article key={job._id} className="card-surface p-5 transition-colors hover:border-slate-300">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/jobs/${job._id}`}
                      className="text-lg font-semibold text-slate-900 hover:text-[#0F4C5C]"
                    >
                      {job.title}
                    </Link>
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

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                    <Link
                      to={`/companies/${job.companyId?._id || job.companyId?.id}`}
                      className="font-medium text-slate-800 hover:underline"
                    >
                      {job.companyId?.name}
                    </Link>
                    {job.companyId?.reviewStatus && (
                      <TrustBadge kind="company" status={job.companyId.reviewStatus} />
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link to={`/jobs/${job._id}`} className="btn-primary py-1.5 px-3 text-xs">
                    Inspect & apply
                  </Link>
                </div>
              </div>

              <p className="mt-3 line-clamp-2 text-sm text-slate-600">{job.description}</p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {job.skills.slice(0, 6).map((skill) => (
                  <span
                    key={skill}
                    className="rounded border border-slate-200 bg-[#F7F8F9] px-2 py-0.5 font-mono text-xs text-slate-700"
                  >
                    {skill}
                  </span>
                ))}
                {job.requiredAssessmentId && (
                  <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    Company procedure check linked
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {job.location} ({job.workMode})
                </span>
                <span>
                  Stipend:{' '}
                  <strong className="font-medium text-slate-800">
                    {job.stipend.disclosed
                      ? `${job.stipend.currency} ${job.stipend.amount.toLocaleString()}/${job.stipend.period}`
                      : 'Undisclosed'}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Deadline: {new Date(job.deadline).toLocaleDateString()}
                </span>
                <span>
                  Destination:{' '}
                  {job.applicationDestination === 'platform'
                    ? 'On CareerOS'
                    : `External (${job.companyId?.domain || 'disclosed'})`}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-slate-500">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} listings)
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
