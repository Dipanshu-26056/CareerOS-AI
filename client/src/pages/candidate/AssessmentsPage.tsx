import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2, Clock, Code2, ShieldCheck, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/StateBlocks';
import { StatusPill } from '../../components/StatusPill';
import { ApiError, apiRequest } from '../../lib/api';
import type {
  AssessmentAttemptRecord,
  AssessmentSummary,
  CandidateQuestion
} from '../../lib/types';

interface ActiveAttemptState {
  attempt: AssessmentAttemptRecord;
  assessment: {
    id: string;
    title: string;
    description: string;
    topic: string;
    assessmentType: 'general_dsa' | 'company_procedure';
    procedureContext?: string;
    version: string;
    durationMinutes: number;
    passingPercentage: number;
    questions: CandidateQuestion[];
  };
}

export function AssessmentsPage() {
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight');
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'all' | 'general_dsa' | 'company_procedure'>('all');
  const [activeSession, setActiveSession] = useState<ActiveAttemptState | null>(null);
  const [answers, setAnswers] = useState<
    Record<string, { selectedOptionIndex?: number; submittedCode?: string }>
  >({});
  const [scoredResult, setScoredResult] = useState<AssessmentAttemptRecord | null>(null);
  const [error, setError] = useState('');
  const [passportMsg, setPassportMsg] = useState('');
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const { data: listData, isLoading } = useQuery({
    queryKey: ['assessments'],
    queryFn: () => apiRequest<{ assessments: AssessmentSummary[] }>('/assessments')
  });

  const { data: attemptsData } = useQuery({
    queryKey: ['my-attempts'],
    queryFn: () => apiRequest<{ attempts: AssessmentAttemptRecord[] }>('/assessments/attempts/mine')
  });

  useEffect(() => {
    if (!activeSession) return;
    const tick = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(activeSession.attempt.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeSession]);

  const startMutation = useMutation({
    mutationFn: (assessmentId: string) =>
      apiRequest<ActiveAttemptState>(`/assessments/${assessmentId}/attempts`, { method: 'POST' }),
    onSuccess: (res) => {
      setError('');
      setScoredResult(null);
      setPassportMsg('');
      const initialAnswers: Record<string, { selectedOptionIndex?: number; submittedCode?: string }> = {};
      for (const q of res.data.assessment.questions) {
        if (q.kind === 'code_task' && q.starterCode) {
          initialAnswers[q.questionId] = { submittedCode: q.starterCode };
        }
      }
      setAnswers(initialAnswers);
      setActiveSession(res.data);
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not start attempt.')
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!activeSession) throw new Error('No active session');
      const formatted = Object.entries(answers).map(([questionId, val]) => ({
        questionId,
        ...val
      }));
      return apiRequest<{ attempt: AssessmentAttemptRecord }>(
        `/assessments/attempts/${activeSession.attempt._id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ answers: formatted })
        }
      );
    },
    onSuccess: (res) => {
      setError('');
      setScoredResult(res.data.attempt);
      setActiveSession(null);
      queryClient.invalidateQueries({ queryKey: ['my-attempts'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Submission failed.')
  });

  const publishPassportMutation = useMutation({
    mutationFn: (attemptId: string) =>
      apiRequest(`/assessments/attempts/${attemptId}/publish-to-passport`, { method: 'POST' }),
    onSuccess: (res) => {
      setPassportMsg(res.message || 'Added to your private Skill Passport.');
      queryClient.invalidateQueries({ queryKey: ['passport-mine'] });
    },
    onError: (err) =>
      setError(err instanceof ApiError ? err.message : 'Could not publish to Skill Passport.')
  });

  const assessments = listData?.data.assessments || [];
  const filteredAssessments =
    activeTab === 'all'
      ? assessments
      : assessments.filter((a) => a.assessmentType === activeTab);
  const pastAttempts = attemptsData?.data.attempts || [];

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (activeSession) {
    const { assessment } = activeSession;
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="card-surface p-5 flex flex-wrap items-center justify-between gap-4 sticky top-16 z-20">
          <div>
            <div className="flex items-center gap-2">
              <StatusPill status={assessment.assessmentType} />
              <span className="font-mono text-xs text-slate-500">v{assessment.version}</span>
            </div>
            <h1 className="mt-1 text-lg font-bold text-slate-900">{assessment.title}</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#F7F8F9] px-3 py-1.5 font-mono text-sm font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-[#0F4C5C]" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>
            <button
              type="button"
              onClick={() => submitMutation.mutate()}
              disabled={submitMutation.isPending}
              className="btn-primary"
            >
              {submitMutation.isPending ? 'Scoring...' : 'Submit for server scoring'}
            </button>
          </div>
        </div>

        {error && <ErrorState message={error} />}

        {assessment.procedureContext && (
          <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-700">
            <strong className="text-slate-900">Assessment scope &amp; procedure: </strong>
            {assessment.procedureContext}
          </div>
        )}

        <div className="space-y-5">
          {assessment.questions.map((q, index) => (
            <div key={q.questionId} className="card-surface p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#0F4C5C]">
                  Question {index + 1} · {q.skillTag}
                </span>
                <span className="font-mono text-xs text-slate-500">{q.points} pts</span>
              </div>

              <p className="text-sm font-medium text-slate-900 leading-relaxed">{q.prompt}</p>

              {q.codeSnippet && (
                <pre className="overflow-x-auto rounded-md border border-slate-800 bg-[#0F172A] p-4 font-mono text-xs text-slate-100 leading-relaxed">
                  <code>{q.codeSnippet}</code>
                </pre>
              )}

              {q.kind !== 'code_task' ? (
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[q.questionId]?.selectedOptionIndex === optIdx;
                    return (
                      <label
                        key={optIdx}
                        className={`flex items-start gap-3 rounded-md border p-3 text-sm cursor-pointer transition-colors ${
                          selected
                            ? 'border-[#0F4C5C] bg-[#EFF6F7] text-slate-900'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.questionId}
                          checked={selected}
                          onChange={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [q.questionId]: { selectedOptionIndex: optIdx }
                            }))
                          }
                          className="mt-0.5 accent-[#0F4C5C]"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-md border border-slate-200 bg-[#F7F8F9] p-3 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800 mb-1.5">
                      Visible test checks ({q.hiddenTestCaseCount} hidden check(s) run server-side):
                    </p>
                    <ul className="space-y-1 font-mono">
                      {q.visibleTestCases.map((tc, i) => (
                        <li key={i}>
                          • {tc.label}: input ({tc.inputSummary}) → expected {tc.expectedOutput}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <label
                      htmlFor={`code-${q.questionId}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Implementation ({q.language || 'typescript'})
                    </label>
                    <textarea
                      id={`code-${q.questionId}`}
                      rows={8}
                      value={answers[q.questionId]?.submittedCode || ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.questionId]: { submittedCode: e.target.value }
                        }))
                      }
                      className="w-full rounded-md border border-slate-700 bg-[#0F172A] p-3 font-mono text-xs text-slate-100 focus:border-[#0F4C5C] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Assessments</h1>
          <p className="mt-1 text-sm text-slate-600">
            Two-stage assessment model: benchmark fundamentals in the{' '}
            <strong>General DSA Codebase Assessment</strong>, then complete{' '}
            <strong>Company Procedure Assessments</strong> tailored to employer requirements.
          </p>
        </div>
        <Link to="/candidate/passport" className="btn-secondary text-xs shrink-0">
          <Award className="h-3.5 w-3.5 text-[#0F4C5C]" />
          Open Skill Passport
        </Link>
      </div>

      {error && <ErrorState message={error} />}
      {passportMsg && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between">
          <span>{passportMsg}</span>
          <Link to="/candidate/passport" className="font-semibold underline">
            Manage sharing →
          </Link>
        </div>
      )}

      {scoredResult && (
        <div className="card-surface border-[#0F4C5C] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase text-[#0F4C5C]">Server-Scored Attempt</p>
              <h2 className="text-xl font-bold text-slate-900">
                Score: {scoredResult.percentage}% ({scoredResult.score}/{scoredResult.maxScore} pts) ·{' '}
                {scoredResult.passed ? 'Passed' : 'Did not meet passing threshold'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => publishPassportMutation.mutate(scoredResult._id)}
              disabled={publishPassportMutation.isPending}
              className="btn-primary text-xs"
            >
              <ShieldCheck className="h-4 w-4" />
              Add to private Skill Passport
            </button>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            {scoredResult.questionResults.map((qr, i) => (
              <div key={qr.questionId} className="rounded-md border border-slate-200 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                    {qr.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    Q{i + 1} · {qr.skillTag}
                  </span>
                  <span className="font-mono text-slate-600">
                    {qr.earnedPoints}/{qr.maxPoints} pts
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{qr.feedback}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            { id: 'all', label: 'All assessments' },
            { id: 'general_dsa', label: '1. General DSA Codebase' },
            { id: 'company_procedure', label: '2. Company Procedure & Role Checks' }
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-[#0F4C5C] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={3} />
      ) : filteredAssessments.length === 0 ? (
        <EmptyState
          title="No assessments in this category yet"
          description="Check back soon or switch tabs to view available assessments."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredAssessments.map((item) => (
            <div
              key={item._id}
              className={`card-surface p-5 flex flex-col justify-between gap-4 ${
                highlightId === item._id ? 'ring-2 ring-[#0F4C5C]' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusPill status={item.assessmentType} />
                  <span className="font-mono text-xs text-slate-500">
                    v{item.version} · {item.durationMinutes}m · Pass {item.passingPercentage}%
                  </span>
                </div>

                <h2 className="text-base font-bold text-slate-900">{item.title}</h2>
                {item.companyId && (
                  <p className="text-xs font-medium text-slate-700">
                    Company: {item.companyId.name}
                    {item.jobId ? ` · Role: ${item.jobId.title}` : ''}
                  </p>
                )}
                <p className="text-sm text-slate-600">{item.description}</p>
                {item.procedureContext && (
                  <p className="rounded bg-[#F7F8F9] p-2.5 text-xs text-slate-600 border border-slate-200/70">
                    {item.procedureContext}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-500">
                  <Code2 className="h-3.5 w-3.5" />
                  {item.questionCount} questions · {item.totalPoints} pts
                </span>
                <button
                  type="button"
                  onClick={() => startMutation.mutate(item._id)}
                  disabled={startMutation.isPending}
                  className="btn-primary py-1.5 px-3 text-xs"
                >
                  Start timed attempt
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pastAttempts.length > 0 && (
        <section className="card-surface p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Your recent attempts</h2>
          <div className="divide-y divide-slate-100">
            {pastAttempts.map((att) => {
              const title =
                typeof att.assessmentId === 'object' ? att.assessmentId.title : 'Assessment';
              return (
                <div
                  key={att._id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{title}</p>
                    <p className="font-mono text-slate-500">
                      v{att.assessmentVersion} · {att.status} ·{' '}
                      {att.completedAt ? new Date(att.completedAt).toLocaleString() : 'In progress'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {att.status === 'submitted' && (
                      <>
                        <span className="font-mono font-bold text-slate-900">
                          {att.percentage}% ({att.passed ? 'Passed' : 'Below pass'})
                        </span>
                        <button
                          type="button"
                          onClick={() => publishPassportMutation.mutate(att._id)}
                          className="btn-secondary py-1 px-2.5 text-xs"
                        >
                          Add to Passport
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
