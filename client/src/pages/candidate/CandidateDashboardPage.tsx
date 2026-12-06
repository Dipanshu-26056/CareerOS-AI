import { useQuery } from '@tanstack/react-query';
import { Award, Briefcase, ClipboardCheck, FileSearch, MessageSquare, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LoadingSkeleton } from '../../components/StateBlocks';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../features/auth/AuthContext';
import { apiRequest } from '../../lib/api';
import type { ApplicationRecord, JobListing, SkillRecordItem } from '../../lib/types';

export function CandidateDashboardPage() {
  const { user } = useAuth();

  const { data: appsData, isLoading: appsLoading } = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => apiRequest<{ applications: ApplicationRecord[] }>('/applications/me')
  });

  const { data: savedData } = useQuery({
    queryKey: ['saved-jobs'],
    queryFn: () =>
      apiRequest<{ savedJobs: Array<{ _id: string; jobId: JobListing }> }>('/jobs/saved/mine')
  });

  const { data: passportData } = useQuery({
    queryKey: ['passport-mine'],
    queryFn: () => apiRequest<{ records: SkillRecordItem[] }>('/assessments/passport/mine')
  });

  const applications = appsData?.data.applications || [];
  const savedJobs = (savedData?.data.savedJobs || []).filter((s) => s.jobId);
  const skillRecords = passportData?.data.records || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600">
            Track your applications, benchmark DSA &amp; company procedures, and manage your Skill
            Passport.
          </p>
        </div>
        <Link to="/jobs" className="btn-primary">
          Browse internships
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/candidate/applications" className="card-surface p-4 hover:border-[#0F4C5C]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Applications</span>
            <Briefcase className="h-4 w-4 text-[#0F4C5C]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900">{applications.length}</p>
        </Link>

        <Link to="/candidate/assessments" className="card-surface p-4 hover:border-[#0F4C5C]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Skill Passport Records</span>
            <Award className="h-4 w-4 text-[#0F4C5C]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900">{skillRecords.length}</p>
        </Link>

        <Link to="/candidate/analyzer" className="card-surface p-4 hover:border-[#0F4C5C]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Role Analyzer &amp; Prep</span>
            <FileSearch className="h-4 w-4 text-[#0F4C5C]" />
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900">Analyze a JD →</p>
        </Link>

        <Link to="/candidate/mock-interview" className="card-surface p-4 hover:border-[#0F4C5C]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Mock Interview</span>
            <MessageSquare className="h-4 w-4 text-[#0F4C5C]" />
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900">Practice Q&amp;A →</p>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 card-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent applications</h2>
            <Link to="/candidate/applications" className="text-xs font-medium text-[#0F4C5C] hover:underline">
              View all
            </Link>
          </div>
          {appsLoading ? (
            <LoadingSkeleton rows={2} />
          ) : applications.length === 0 ? (
            <p className="text-sm text-slate-500">
              You have not applied to any internships yet.{' '}
              <Link to="/jobs" className="text-[#0F4C5C] underline">
                Explore reviewed listings
              </Link>
              .
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {applications.slice(0, 5).map((app) => (
                <div key={app._id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <Link
                      to={`/jobs/${app.jobId?._id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-[#0F4C5C]"
                    >
                      {app.jobId?.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {app.jobId?.companyId?.name} · Applied{' '}
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <StatusPill status={app.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 space-y-4">
          <div className="card-surface p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ClipboardCheck className="h-4 w-4 text-[#0F4C5C]" />
              <span>Two-track Assessment Readiness</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Start with the <strong>General DSA Codebase Assessment</strong> to establish baseline
              algorithmic evidence, then take <strong>Company Procedure Assessments</strong> linked
              to specific hiring teams.
            </p>
            <Link to="/candidate/assessments" className="btn-secondary w-full text-xs">
              Open assessments
            </Link>
          </div>

          <div className="card-surface p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Saved internships ({savedJobs.length})
            </h2>
            {savedJobs.length === 0 ? (
              <p className="text-xs text-slate-500">No saved internships yet.</p>
            ) : (
              <ul className="space-y-2">
                {savedJobs.slice(0, 4).map((item) => (
                  <li key={item._id} className="text-xs">
                    <Link
                      to={`/jobs/${item.jobId._id}`}
                      className="font-medium text-slate-800 hover:text-[#0F4C5C]"
                    >
                      {item.jobId.title}
                    </Link>
                    <span className="block text-slate-500">{item.jobId.companyId?.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
