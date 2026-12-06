import { ArrowRight, CheckCircle2, ClipboardCheck, FileSearch, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-12 py-4">
      <section className="card-surface overflow-hidden">
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D0D5DD] bg-[#F7F8F9] px-3 py-1 text-xs font-medium text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0F4C5C]" />
              <span>Transparent listing reviews · Evidence-backed preparation</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl leading-tight">
              Discover reviewed internships and prepare with measurable skill evidence.
            </h1>

            <p className="max-w-2xl text-base text-slate-600 leading-relaxed">
              CareerOS connects early-career candidates with reviewed internship openings, breaks
              down role descriptions into grounded prep tasks, and pairs a foundational DSA
              codebase assessment with company-specific hiring procedure rounds.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/jobs" className="btn-primary">
                Browse reviewed internships
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user ? (
                <Link to="/register" className="btn-secondary">
                  Create candidate or employer account
                </Link>
              ) : (
                <Link
                  to={
                    user.role === 'employer'
                      ? '/employer/jobs'
                      : user.role === 'admin'
                        ? '/admin/queue'
                        : '/candidate/dashboard'
                  }
                  className="btn-secondary"
                >
                  Open my workspace
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-lg border border-[#E2E5E9] bg-[#F7F8F9] p-5 space-y-3.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500">
                Connected candidate workflow
              </p>
              {[
                {
                  step: '01',
                  title: 'Inspect trust evidence before applying',
                  desc: 'See review status, reviewer date, deadline, and application destination.'
                },
                {
                  step: '02',
                  title: 'Analyze JD & build a prep checklist',
                  desc: 'Separates assessed skills from self-reported skills with source phrases.'
                },
                {
                  step: '03',
                  title: 'General DSA + Company Procedure Rounds',
                  desc: 'Prove baseline DSA debugging first, then take company-specific role checks.'
                },
                {
                  step: '04',
                  title: 'Private-by-default Skill Passport',
                  desc: 'Control exactly which scored attempts you share via revocable links.'
                }
              ].map((item) => (
                <div
                  key={item.step}
                  className="flex gap-3 rounded-md border border-slate-200/80 bg-white p-3"
                >
                  <span className="font-mono text-xs font-semibold text-[#0F4C5C] pt-0.5">
                    {item.step}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="card-surface p-5 space-y-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#EFF6F7] text-[#0F4C5C]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">Honest verification states</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            New employer listings stay pending until reviewed. Badges show exactly what was checked
            (e.g., domain details, last-confirmed date) without claiming any job is guaranteed.
          </p>
        </div>

        <div className="card-surface p-5 space-y-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#EFF6F7] text-[#0F4C5C]">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">Two-stage assessment engine</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Take the platform&apos;s General DSA Codebase Assessment to benchmark core algorithms,
            then complete company-created assessments matched to their exact hiring procedure.
          </p>
        </div>

        <div className="card-surface p-5 space-y-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#EFF6F7] text-[#0F4C5C]">
            <FileSearch className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">Grounded AI preparation</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Schema-validated job breakdown, editable prep plans, and rubric-scored text mock
            interviews grounded in the role text—with clear AI disclaimers at every step.
          </p>
        </div>
      </section>

      <section className="card-surface p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>Built for candidates, recruiters, and trust reviewers</span>
          </div>
          <p className="text-sm text-slate-600">
            Employers manage company verification, procedure assessments, and applicant timelines in
            one workspace.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/jobs" className="btn-secondary">
            Explore listings
          </Link>
          <Link to="/register" className="btn-primary">
            <Sparkles className="h-4 w-4" />
            Get started
          </Link>
        </div>
      </section>
    </div>
  );
}
