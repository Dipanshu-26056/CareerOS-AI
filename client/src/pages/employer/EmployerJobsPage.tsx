import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw, Users, XCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/StateBlocks';
import { TrustBadge } from '../../components/TrustBadge';
import { ApiError, apiRequest } from '../../lib/api';
import type { AssessmentSummary, JobListing } from '../../lib/types';

export function EmployerJobsPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('software_engineering');
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('TypeScript, Node.js, MongoDB');
  const [location, setLocation] = useState('Remote (India)');
  const [workMode, setWorkMode] = useState<'remote' | 'hybrid' | 'onsite'>('remote');
  const [stipendAmount, setStipendAmount] = useState('25000');
  const [durationWeeks, setDurationWeeks] = useState('12');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [requiredAssessmentId, setRequiredAssessmentId] = useState('');
  const [procedureSummary, setProcedureSummary] = useState(
    'General DSA Baseline -> Company Procedure Assessment -> Technical Pairing'
  );
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['employer-jobs'],
    queryFn: () => apiRequest<{ jobs: JobListing[] }>('/jobs/employer/mine')
  });

  const { data: myAssessmentsData } = useQuery({
    queryKey: ['employer-assessments'],
    queryFn: () => apiRequest<{ assessments: AssessmentSummary[] }>('/assessments/employer/mine')
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const steps = procedureSummary
        .split('->')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((stepTitle, idx) => ({
          stepOrder: idx + 1,
          title: stepTitle,
          description: `Stage ${idx + 1} of the company hiring procedure.`
        }));

      return apiRequest('/jobs', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          description,
          skills: skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          location,
          workMode,
          stipend: {
            amount: Number(stipendAmount) || 0,
            currency: 'INR',
            period: 'month',
            disclosed: true
          },
          durationWeeks: Number(durationWeeks) || 12,
          deadline: new Date(deadline).toISOString(),
          applicationDestination: 'platform',
          submitForReview: true,
          requiredAssessmentId: requiredAssessmentId || undefined,
          hiringProcedureSteps: steps
        })
      });
    },
    onSuccess: (res) => {
      setError('');
      setNotice(res.message || 'Listing submitted for review.');
      setShowCreate(false);
      setTitle('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create listing.')
  });

  const reconfirmMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/jobs/${id}/reconfirm`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employer-jobs'] })
  });

  const closeMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/jobs/${id}/close`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employer-jobs'] })
  });

  const jobs = data?.data.jobs || [];
  const companyAssessments = myAssessmentsData?.data.assessments || [];

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Recruiter Listings</h1>
          <p className="mt-1 text-sm text-slate-600">
            New listings stay pending until a reviewer approves them. Attach your company procedure
            assessment so candidates know what to complete.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((p) => !p)}
          className="btn-primary text-xs"
        >
          <Plus className="h-4 w-4" />
          {showCreate ? 'Close form' : 'New internship listing'}
        </button>
      </div>

      {error && <ErrorState message={error} />}
      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          {notice}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreate} className="card-surface p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Submit new internship</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="j-title" className="block text-xs font-medium text-slate-700">
                Role title
              </label>
              <input
                id="j-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Backend Engineering Intern"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="j-cat" className="block text-xs font-medium text-slate-700">
                Category
              </label>
              <select
                id="j-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field mt-1"
              >
                <option value="software_engineering">Software Engineering</option>
                <option value="data_science">Data Science</option>
                <option value="devops">DevOps</option>
                <option value="product">Product</option>
                <option value="design">Design</option>
              </select>
            </div>
            <div>
              <label htmlFor="j-loc" className="block text-xs font-medium text-slate-700">
                Location
              </label>
              <input
                id="j-loc"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="j-mode" className="block text-xs font-medium text-slate-700">
                Work mode
              </label>
              <select
                id="j-mode"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as 'remote' | 'hybrid' | 'onsite')}
                className="input-field mt-1"
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </select>
            </div>
            <div>
              <label htmlFor="j-stipend" className="block text-xs font-medium text-slate-700">
                Monthly stipend (INR)
              </label>
              <input
                id="j-stipend"
                type="number"
                min={0}
                value={stipendAmount}
                onChange={(e) => setStipendAmount(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="j-deadline" className="block text-xs font-medium text-slate-700">
                Application deadline
              </label>
              <input
                id="j-deadline"
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="input-field mt-1"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="j-skills" className="block text-xs font-medium text-slate-700">
                Required skills (comma-separated)
              </label>
              <input
                id="j-skills"
                type="text"
                required
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="j-assess" className="block text-xs font-medium text-slate-700">
                Linked Company Procedure Assessment (optional)
              </label>
              <select
                id="j-assess"
                value={requiredAssessmentId}
                onChange={(e) => setRequiredAssessmentId(e.target.value)}
                className="input-field mt-1"
              >
                <option value="">None linked yet</option>
                {companyAssessments.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.title} (v{a.version})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="j-proc" className="block text-xs font-medium text-slate-700">
              Hiring procedure stages (separated by &ldquo;-&gt;&rdquo;)
            </label>
            <input
              id="j-proc"
              type="text"
              value={procedureSummary}
              onChange={(e) => setProcedureSummary(e.target.value)}
              className="input-field mt-1"
            />
          </div>

          <div>
            <label htmlFor="j-desc" className="block text-xs font-medium text-slate-700">
              Role description (min 30 chars)
            </label>
            <textarea
              id="j-desc"
              rows={4}
              required
              minLength={30}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field mt-1"
            />
          </div>

          <button type="submit" disabled={createMutation.isPending} className="btn-primary">
            {createMutation.isPending ? 'Submitting...' : 'Submit listing for review'}
          </button>
        </form>
      )}

      {isLoading ? (
        <LoadingSkeleton rows={3} />
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No listings created yet"
          description="Make sure your Company Profile is set up, then publish your first internship listing."
        />
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div
              key={job._id}
              className="card-surface p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-slate-900">{job.title}</span>
                  <TrustBadge kind="job" status={job.status} />
                </div>
                <p className="text-xs text-slate-500">
                  {job.location} · {job.workMode} · Deadline{' '}
                  {new Date(job.deadline).toLocaleDateString()} · {job.applicantCount || 0}{' '}
                  applicant(s)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/employer/jobs/${job._id}/applicants`}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <Users className="h-3.5 w-3.5" />
                  Applicants ({job.applicantCount || 0})
                </Link>
                {['approved', 'reconfirmation_due'].includes(job.status) && (
                  <button
                    type="button"
                    onClick={() => reconfirmMutation.mutate(job._id)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reconfirm
                  </button>
                )}
                {job.status !== 'closed' && (
                  <button
                    type="button"
                    onClick={() => closeMutation.mutate(job._id)}
                    className="btn-secondary py-1.5 px-3 text-xs text-red-700"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Close
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
