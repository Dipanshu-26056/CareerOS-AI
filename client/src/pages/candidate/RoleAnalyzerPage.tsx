import { AlertTriangle, CheckCircle2, FileSearch, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ErrorState } from '../../components/StateBlocks';
import { ApiError, apiRequest } from '../../lib/api';

interface AnalysisResult {
  roleSummary: string;
  requiredSkills: Array<{ name: string; importance: string; evidenceInText: string }>;
  preferredSkills: string[];
  interviewTopics: string[];
  prepTasks: Array<{ title: string; reason: string }>;
  uncertainties: string[];
}

export function RoleAnalyzerPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const prefill = (location.state as {
    jobId?: string;
    jobTitle?: string;
    companyName?: string;
    description?: string;
  } | null) || {};

  const [jobTitle, setJobTitle] = useState(prefill.jobTitle || '');
  const [roleCategory, setRoleCategory] = useState('software_engineering');
  const [description, setDescription] = useState(prefill.description || '');
  const [loading, setLoading] = useState(false);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    analysis: AnalysisResult;
    meta: { modelVersion: string; promptVersion: string; disclaimer: string };
  } | null>(null);

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{
        analysis: AnalysisResult;
        meta: { modelVersion: string; promptVersion: string; disclaimer: string };
      }>('/ai/job-analysis', {
        method: 'POST',
        body: JSON.stringify({ jobTitle, roleCategory, description })
      });
      setResult(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePrepPlan = async () => {
    setError('');
    setCreatingPlan(true);
    try {
      await apiRequest('/ai/prep-plans', {
        method: 'POST',
        body: JSON.stringify({
          jobId: prefill.jobId,
          roleTitle: jobTitle,
          companyName: prefill.companyName,
          description
        })
      });
      navigate('/candidate/prep-plan');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create prep plan.');
    } finally {
      setCreatingPlan(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Role Analyzer</h1>
        <p className="mt-1 text-sm text-slate-600">
          Paste any internship description to extract required skills with source phrases, likely
          interview topics, and ambiguities.
        </p>
      </div>

      {error && <ErrorState message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleAnalyze} className="lg:col-span-5 card-surface p-5 space-y-4">
          <div>
            <label htmlFor="ana-title" className="block text-sm font-medium text-slate-800">
              Role title
            </label>
            <input
              id="ana-title"
              type="text"
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Backend Engineering Intern"
              className="input-field mt-1"
            />
          </div>

          <div>
            <label htmlFor="ana-cat" className="block text-sm font-medium text-slate-800">
              Role category
            </label>
            <select
              id="ana-cat"
              value={roleCategory}
              onChange={(e) => setRoleCategory(e.target.value)}
              className="input-field mt-1"
            >
              <option value="software_engineering">Software Engineering</option>
              <option value="data_science">Data &amp; Analytics</option>
              <option value="devops">DevOps / Platform</option>
              <option value="product">Product</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="ana-desc" className="block text-sm font-medium text-slate-800">
              Pasted job description
            </label>
            <textarea
              id="ana-desc"
              rows={9}
              required
              minLength={30}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste the role responsibilities, required tech stack, and qualifications..."
              className="input-field mt-1 text-xs leading-relaxed"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            <FileSearch className="h-4 w-4" />
            {loading ? 'Analyzing...' : 'Analyze role requirements'}
          </button>
        </form>

        <div className="lg:col-span-7">
          {!result ? (
            <div className="card-surface p-8 text-center text-sm text-slate-500">
              Submit a role title and description on the left to inspect extracted skills and
              interview topics.
            </div>
          ) : (
            <div className="card-surface p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="rounded bg-[#EFF6F7] px-2 py-0.5 font-mono text-[11px] font-medium text-[#0F4C5C]">
                    AI-generated · {result.meta.modelVersion}
                  </span>
                  <p className="mt-1.5 text-sm text-slate-800">{result.analysis.roleSummary}</p>
                </div>
                <button
                  type="button"
                  onClick={handleGeneratePrepPlan}
                  disabled={creatingPlan}
                  className="btn-primary text-xs shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {creatingPlan ? 'Saving plan...' : 'Save personalized prep plan'}
                </button>
              </div>

              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Required skills &amp; source evidence
                </h2>
                <div className="mt-2 space-y-2">
                  {result.analysis.requiredSkills.map((skill, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-slate-200 bg-[#F7F8F9] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{skill.name}</span>
                        <span className="font-mono uppercase text-[10px] text-slate-500">
                          {skill.importance} priority
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">
                        Source phrase: &ldquo;{skill.evidenceInText}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {result.analysis.preferredSkills.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Preferred / bonus</h2>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {result.analysis.preferredSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded border border-slate-200 px-2 py-0.5 text-xs text-slate-700"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h2 className="text-sm font-semibold text-slate-900">Likely interview topics</h2>
                <ul className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                  {result.analysis.interviewTopics.map((topic) => (
                    <li key={topic} className="flex items-center gap-1.5 text-xs text-slate-700">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#0F4C5C] shrink-0" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {result.analysis.uncertainties.length > 0 && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Uncertainties / missing details in posting</span>
                  </div>
                  <ul className="list-disc pl-5 text-xs text-amber-900/90 space-y-0.5">
                    {result.analysis.uncertainties.map((u, i) => (
                      <li key={i}>{u}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
                {result.meta.disclaimer}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
