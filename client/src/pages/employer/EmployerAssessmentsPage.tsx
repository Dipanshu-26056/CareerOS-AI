import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/StateBlocks';
import { StatusPill } from '../../components/StatusPill';
import { ApiError, apiRequest } from '../../lib/api';
import type { AssessmentSummary, JobListing } from '../../lib/types';

export function EmployerAssessmentsPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [jobId, setJobId] = useState('');
  const [procedureContext, setProcedureContext] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('25');
  const [passingPercentage, setPassingPercentage] = useState('65');

  const [qPrompt, setQPrompt] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrect, setQCorrect] = useState('0');
  const [qExplanation, setQExplanation] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const { data: assessData, isLoading } = useQuery({
    queryKey: ['employer-assessments'],
    queryFn: () => apiRequest<{ assessments: AssessmentSummary[] }>('/assessments/employer/mine')
  });

  const { data: jobsData } = useQuery({
    queryKey: ['employer-jobs'],
    queryFn: () => apiRequest<{ jobs: JobListing[] }>('/jobs/employer/mine')
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/assessments', {
        method: 'POST',
        body: JSON.stringify({
          title,
          topic,
          description,
          assessmentType: 'company_procedure',
          jobId: jobId || undefined,
          procedureContext,
          durationMinutes: Number(durationMinutes) || 25,
          passingPercentage: Number(passingPercentage) || 65,
          published: true,
          questions: [
            {
              questionId: 'cp-q1',
              kind: 'mcq',
              prompt: qPrompt,
              options: [qOpt1, qOpt2, qOpt3].filter(Boolean),
              correctOptionIndex: Number(qCorrect) || 0,
              explanation: qExplanation,
              points: 100,
              skillTag: topic || 'Company Procedure'
            }
          ]
        })
      }),
    onSuccess: () => {
      setError('');
      setNotice('Company procedure assessment created and published.');
      setShowCreate(false);
      queryClient.invalidateQueries({ queryKey: ['employer-assessments'] });
      queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Creation failed.')
  });

  const assessments = assessData?.data.assessments || [];
  const jobs = jobsData?.data.jobs || [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Company Procedure &amp; Requirement Assessments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Candidates start with the platform&apos;s General DSA assessment, then take your custom
            procedure round aligned to your team&apos;s workflow and role requirements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((p) => !p)}
          className="btn-primary text-xs"
        >
          <Plus className="h-4 w-4" />
          {showCreate ? 'Close builder' : 'New company assessment'}
        </button>
      </div>

      {error && <ErrorState message={error} />}
      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          {notice}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleSubmit} className="card-surface p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Create Company Procedure Assessment
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ca-title" className="block text-xs font-medium text-slate-700">
                Assessment title
              </label>
              <input
                id="ca-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Round 1: Production API & Schema Design"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="ca-topic" className="block text-xs font-medium text-slate-700">
                Primary skill tag
              </label>
              <input
                id="ca-topic"
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Backend API Procedure"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="ca-job" className="block text-xs font-medium text-slate-700">
                Link to internship listing (optional)
              </label>
              <select
                id="ca-job"
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
                className="input-field mt-1"
              >
                <option value="">General company screening</option>
                {jobs.map((j) => (
                  <option key={j._id} value={j._id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="ca-dur" className="block text-xs font-medium text-slate-700">
                  Duration (min)
                </label>
                <input
                  id="ca-dur"
                  type="number"
                  min={5}
                  max={180}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label htmlFor="ca-pass" className="block text-xs font-medium text-slate-700">
                  Pass %
                </label>
                <input
                  id="ca-pass"
                  type="number"
                  min={30}
                  max={100}
                  value={passingPercentage}
                  onChange={(e) => setPassingPercentage(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="ca-proc" className="block text-xs font-medium text-slate-700">
              Company hiring procedure explanation
            </label>
            <input
              id="ca-proc"
              type="text"
              required
              value={procedureContext}
              onChange={(e) => setProcedureContext(e.target.value)}
              placeholder="Step 1 of our engineering interview: checks REST error semantics and ownership rules."
              className="input-field mt-1"
            />
          </div>

          <div>
            <label htmlFor="ca-desc" className="block text-xs font-medium text-slate-700">
              Description for candidates
            </label>
            <textarea
              id="ca-desc"
              rows={2}
              required
              minLength={15}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field mt-1"
            />
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Procedure Question 1
            </h3>
            <textarea
              rows={2}
              required
              minLength={10}
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder="Question prompt testing your company procedure or role requirement..."
              className="input-field text-xs"
            />
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                required
                value={qOpt1}
                onChange={(e) => setQOpt1(e.target.value)}
                placeholder="Option A (index 0)"
                className="input-field text-xs"
              />
              <input
                type="text"
                required
                value={qOpt2}
                onChange={(e) => setQOpt2(e.target.value)}
                placeholder="Option B (index 1)"
                className="input-field text-xs"
              />
              <input
                type="text"
                required
                value={qOpt3}
                onChange={(e) => setQOpt3(e.target.value)}
                placeholder="Option C (index 2)"
                className="input-field text-xs"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="ca-corr" className="block text-xs font-medium text-slate-700">
                  Correct option
                </label>
                <select
                  id="ca-corr"
                  value={qCorrect}
                  onChange={(e) => setQCorrect(e.target.value)}
                  className="input-field mt-1 text-xs"
                >
                  <option value="0">Option A</option>
                  <option value="1">Option B</option>
                  <option value="2">Option C</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ca-exp" className="block text-xs font-medium text-slate-700">
                  Answer explanation
                </label>
                <input
                  id="ca-exp"
                  type="text"
                  required
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Why this matches your company engineering standard"
                  className="input-field mt-1 text-xs"
                />
              </div>
            </div>
          </div>

          <button type="submit" disabled={createMutation.isPending} className="btn-primary">
            {createMutation.isPending ? 'Publishing...' : 'Publish company assessment'}
          </button>
        </form>
      )}

      {isLoading ? (
        <LoadingSkeleton rows={2} />
      ) : assessments.length === 0 ? (
        <EmptyState
          title="No company procedure assessments yet"
          description="Create a tailored procedure assessment and link it to one of your internship listings."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assessments.map((a) => (
            <div key={a._id} className="card-surface p-5 space-y-2">
              <div className="flex items-center justify-between">
                <StatusPill status={a.assessmentType} />
                <span className="font-mono text-xs text-slate-500">
                  v{a.version} · {a.durationMinutes}m
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                <ClipboardCheck className="h-4 w-4 text-[#0F4C5C]" />
                {a.title}
              </h2>
              {a.jobId && <p className="text-xs text-[#0F4C5C]">Linked role: {a.jobId.title}</p>}
              <p className="text-xs text-slate-600">{a.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
