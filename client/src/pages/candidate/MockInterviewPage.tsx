import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ErrorState, LoadingSkeleton } from '../../components/StateBlocks';
import { ApiError, apiRequest } from '../../lib/api';

interface InterviewTurn {
  turnNumber: number;
  question: string;
  topic: string;
  candidateAnswer?: string;
  rubricScores?: {
    correctness: number;
    reasoning: number;
    clarity: number;
    technicalKnowledge: number;
  };
  evidenceQuote?: string;
  feedback?: string;
  nextSteps?: string[];
}

interface InterviewSessionItem {
  _id: string;
  roleTitle: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  status: 'active' | 'completed';
  maxTurns: number;
  turns: InterviewTurn[];
  overallFeedback?: string;
  modelVersion: string;
  createdAt: string;
}

export function MockInterviewPage() {
  const queryClient = useQueryClient();
  const [roleTitle, setRoleTitle] = useState('Backend Engineering Intern');
  const [difficulty, setDifficulty] = useState<'foundational' | 'intermediate' | 'advanced'>(
    'intermediate'
  );
  const [roleContext, setRoleContext] = useState(
    'Node.js, Express, TypeScript, MongoDB indexing, REST API design, and DSA problem solving.'
  );
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [error, setError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['interviews'],
    queryFn: () => apiRequest<{ sessions: InterviewSessionItem[] }>('/ai/interviews')
  });

  const sessions = data?.data.sessions || [];
  const activeSession =
    sessions.find((s) => s._id === activeSessionId) ||
    sessions.find((s) => s.status === 'active') ||
    sessions[0] ||
    null;

  const startMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ session: InterviewSessionItem }>('/ai/interviews', {
        method: 'POST',
        body: JSON.stringify({ roleTitle, difficulty, roleContext })
      }),
    onSuccess: (res) => {
      setError('');
      setActiveSessionId(res.data.session._id);
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not start session.')
  });

  const turnMutation = useMutation({
    mutationFn: () => {
      if (!activeSession) throw new Error('No active session');
      return apiRequest<{ session: InterviewSessionItem }>(
        `/ai/interviews/${activeSession._id}/turns`,
        {
          method: 'POST',
          body: JSON.stringify({ answer: answerText })
        }
      );
    },
    onSuccess: () => {
      setError('');
      setAnswerText('');
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not submit answer.')
  });

  const handleStart = (e: FormEvent) => {
    e.preventDefault();
    startMutation.mutate();
  };

  const handleTurnSubmit = (e: FormEvent) => {
    e.preventDefault();
    turnMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Text Mock Interview</h1>
        <p className="mt-1 text-sm text-slate-600">
          One question at a time, grounded in role requirements and scored against a 4-part rubric.
          Feedback is AI-generated for practice only.
        </p>
      </div>

      {error && <ErrorState message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-4">
          <form onSubmit={handleStart} className="card-surface p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Start new practice session</h2>
            <div>
              <label htmlFor="mi-role" className="block text-xs font-medium text-slate-700">
                Target role
              </label>
              <input
                id="mi-role"
                type="text"
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label htmlFor="mi-diff" className="block text-xs font-medium text-slate-700">
                Difficulty
              </label>
              <select
                id="mi-diff"
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as 'foundational' | 'intermediate' | 'advanced')
                }
                className="input-field mt-1"
              >
                <option value="foundational">Foundational</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label htmlFor="mi-ctx" className="block text-xs font-medium text-slate-700">
                Role skills / context
              </label>
              <textarea
                id="mi-ctx"
                rows={3}
                required
                value={roleContext}
                onChange={(e) => setRoleContext(e.target.value)}
                className="input-field mt-1 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={startMutation.isPending}
              className="btn-primary w-full text-xs"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {startMutation.isPending ? 'Starting...' : 'Start mock interview'}
            </button>
          </form>

          {sessions.length > 0 && (
            <div className="card-surface p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Past sessions
              </h3>
              <div className="space-y-1.5">
                {sessions.map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    onClick={() => setActiveSessionId(s._id)}
                    className={`w-full rounded border p-2.5 text-left text-xs ${
                      activeSession?._id === s._id
                        ? 'border-[#0F4C5C] bg-[#EFF6F7]'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <p className="font-semibold text-slate-900 truncate">{s.roleTitle}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {s.difficulty} · {s.status}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-8">
          {isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : !activeSession ? (
            <div className="card-surface p-8 text-center text-sm text-slate-500">
              Configure a target role on the left to begin a 4-question text mock interview.
            </div>
          ) : (
            <div className="card-surface p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{activeSession.roleTitle}</h2>
                  <p className="font-mono text-xs text-slate-500">
                    {activeSession.difficulty} · {activeSession.modelVersion} · AI practice feedback
                  </p>
                </div>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
                  {activeSession.status}
                </span>
              </div>

              <div className="space-y-4">
                {activeSession.turns.map((turn) => (
                  <div key={turn.turnNumber} className="space-y-3 rounded-lg border border-slate-200 p-4">
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-[#0F4C5C]">
                        Question {turn.turnNumber}/{activeSession.maxTurns} · {turn.topic}
                      </span>
                      <p className="mt-1 text-sm font-medium text-slate-900">{turn.question}</p>
                    </div>

                    {turn.candidateAnswer && (
                      <div className="rounded-md bg-[#F7F8F9] p-3 text-xs text-slate-800 border border-slate-200/80">
                        <span className="font-semibold text-slate-600 block mb-1">Your answer:</span>
                        {turn.candidateAnswer}
                      </div>
                    )}

                    {turn.rubricScores && (
                      <div className="rounded-md border border-[#BBD8DF] bg-[#EFF6F7]/50 p-3.5 space-y-2 text-xs">
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono">
                          <div>Correctness: {turn.rubricScores.correctness}/5</div>
                          <div>Reasoning: {turn.rubricScores.reasoning}/5</div>
                          <div>Clarity: {turn.rubricScores.clarity}/5</div>
                          <div>Tech Depth: {turn.rubricScores.technicalKnowledge}/5</div>
                        </div>
                        <p className="text-slate-700">{turn.feedback}</p>
                        {turn.evidenceQuote && (
                          <p className="text-slate-600 italic">
                            Evidence from your answer: &ldquo;{turn.evidenceQuote}&rdquo;
                          </p>
                        )}
                        {turn.nextSteps && turn.nextSteps.length > 0 && (
                          <ul className="list-disc pl-4 text-slate-700">
                            {turn.nextSteps.map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {activeSession.status === 'active' ? (
                <form onSubmit={handleTurnSubmit} className="space-y-3 border-t border-slate-100 pt-4">
                  <label htmlFor="mi-ans" className="block text-xs font-medium text-slate-700">
                    Your response
                  </label>
                  <textarea
                    id="mi-ans"
                    rows={4}
                    required
                    minLength={10}
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Explain your approach, tradeoffs, data structures, and edge cases..."
                    className="input-field"
                  />
                  <button
                    type="submit"
                    disabled={turnMutation.isPending}
                    className="btn-primary text-xs"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {turnMutation.isPending ? 'Evaluating...' : 'Submit answer'}
                  </button>
                </form>
              ) : (
                activeSession.overallFeedback && (
                  <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                    <strong>Session summary: </strong>
                    {activeSession.overallFeedback}
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
