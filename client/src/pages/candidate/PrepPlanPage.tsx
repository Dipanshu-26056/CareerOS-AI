import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Check, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/StateBlocks';
import { apiRequest } from '../../lib/api';

interface PrepTask {
  id: string;
  title: string;
  objective: string;
  reason: string;
  estimatedMinutes: number;
  sourcePhrase?: string;
  status: 'todo' | 'in_progress' | 'done' | 'dismissed';
  order: number;
}

interface PrepPlanItem {
  _id: string;
  roleTitle: string;
  companyName?: string;
  roleSummary: string;
  requirements: Array<{
    name: string;
    importance: string;
    status: 'assessed' | 'self_reported' | 'missing';
  }>;
  tasks: PrepTask[];
  modelVersion: string;
  generatedAt: string;
}

export function PrepPlanPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['prep-plans'],
    queryFn: () => apiRequest<{ plans: PrepPlanItem[] }>('/ai/prep-plans')
  });

  const updateTasksMutation = useMutation({
    mutationFn: ({ planId, tasks }: { planId: string; tasks: PrepTask[] }) =>
      apiRequest(`/ai/prep-plans/${planId}/tasks`, {
        method: 'PATCH',
        body: JSON.stringify({ tasks })
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['prep-plans'] })
  });

  const plans = data?.data.plans || [];

  const toggleDone = (plan: PrepPlanItem, taskId: string) => {
    const updated = plan.tasks.map((t) =>
      t.id === taskId ? { ...t, status: t.status === 'done' ? ('todo' as const) : ('done' as const) } : t
    );
    updateTasksMutation.mutate({ planId: plan._id, tasks: updated });
  };

  const dismissTask = (plan: PrepPlanItem, taskId: string) => {
    const updated = plan.tasks.map((t) =>
      t.id === taskId ? { ...t, status: 'dismissed' as const } : t
    );
    updateTasksMutation.mutate({ planId: plan._id, tasks: updated });
  };

  const moveTask = (plan: PrepPlanItem, idx: number, dir: -1 | 1) => {
    const visible = [...plan.tasks];
    const target = idx + dir;
    if (target < 0 || target >= visible.length) return;
    const temp = visible[idx];
    visible[idx] = visible[target];
    visible[target] = temp;
    const reordered = visible.map((t, i) => ({ ...t, order: i }));
    updateTasksMutation.mutate({ planId: plan._id, tasks: reordered });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Personalized Preparation Plans</h1>
          <p className="mt-1 text-sm text-slate-600">
            Explicitly separates assessment-verified skills from self-reported skills. Completing a
            plan prepares you for interviews—it does not guarantee selection.
          </p>
        </div>
        <Link to="/candidate/analyzer" className="btn-primary text-xs">
          Analyze another role
        </Link>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={3} />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : 'Failed to load plans.'} />
      ) : plans.length === 0 ? (
        <EmptyState
          title="No saved preparation plans"
          description="Analyze a job description in the Role Analyzer to generate an editable skill-gap plan."
          action={
            <Link to="/candidate/analyzer" className="btn-primary">
              Go to Role Analyzer
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {plans.map((plan) => {
            const activeTasks = plan.tasks.filter((t) => t.status !== 'dismissed');
            return (
              <div key={plan._id} className="card-surface p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {plan.roleTitle}
                      {plan.companyName ? ` · ${plan.companyName}` : ''}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">{plan.roleSummary}</p>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                    {plan.modelVersion} · {new Date(plan.generatedAt).toLocaleDateString()}
                  </span>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Skill coverage breakdown
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {plan.requirements.map((req, i) => (
                      <span
                        key={i}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                          req.status === 'assessed'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : req.status === 'self_reported'
                              ? 'border-sky-200 bg-sky-50 text-sky-800'
                              : 'border-amber-200 bg-amber-50 text-amber-900'
                        }`}
                      >
                        {req.name} ·{' '}
                        {req.status === 'assessed'
                          ? 'Assessed'
                          : req.status === 'self_reported'
                            ? 'Self-reported'
                            : 'Gap to study'}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Actionable checklist ({activeTasks.filter((t) => t.status === 'done').length}/
                    {activeTasks.length} completed)
                  </p>
                  {activeTasks.map((task, idx) => (
                    <div
                      key={task.id}
                      className={`rounded-md border p-3.5 flex items-start justify-between gap-3 ${
                        task.status === 'done'
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleDone(plan, task.id)}
                          aria-label="Toggle task complete"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                            task.status === 'done'
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {task.status === 'done' && <Check className="h-3.5 w-3.5" />}
                        </button>
                        <div className="space-y-1">
                          <p
                            className={`text-sm font-medium ${
                              task.status === 'done'
                                ? 'line-through text-slate-500'
                                : 'text-slate-900'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="text-xs text-slate-600">{task.objective}</p>
                          <p className="text-[11px] text-slate-500">
                            {task.reason} · ~{task.estimatedMinutes} mins
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveTask(plan, idx, -1)}
                          aria-label="Move up"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveTask(plan, idx, 1)}
                          aria-label="Move down"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissTask(plan, task.id)}
                          aria-label="Dismiss task"
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
