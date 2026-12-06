import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Copy, Eye, Lock, Share2, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/StateBlocks';
import { StatusPill } from '../../components/StatusPill';
import { ApiError, apiRequest } from '../../lib/api';
import type { SkillRecordItem } from '../../lib/types';

interface ShareLinkItem {
  _id: string;
  token: string;
  label: string;
  includedRecordIds: string[];
  includeProfileSummary: boolean;
  expiresAt?: string;
  revokedAt?: string;
  accessCount: number;
  createdAt: string;
}

export function SkillPassportPage() {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [label, setLabel] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('30');
  const [includeProfileSummary, setIncludeProfileSummary] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState('');
  const [copiedToken, setCopiedToken] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['passport-mine'],
    queryFn: () =>
      apiRequest<{ records: SkillRecordItem[]; shareLinks: ShareLinkItem[] }>(
        '/assessments/passport/mine'
      )
  });

  const createLinkMutation = useMutation({
    mutationFn: () =>
      apiRequest('/assessments/passport/share-links', {
        method: 'POST',
        body: JSON.stringify({
          label,
          includedRecordIds: selectedIds,
          includeProfileSummary,
          expiresInDays: expiresInDays ? Number(expiresInDays) : undefined
        })
      }),
    onSuccess: () => {
      setError('');
      setLabel('');
      setSelectedIds([]);
      setShowPreview(false);
      queryClient.invalidateQueries({ queryKey: ['passport-mine'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Could not create link.')
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/assessments/passport/share-links/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['passport-mine'] })
  });

  const records = data?.data.records || [];
  const shareLinks = data?.data.shareLinks || [];

  const toggleRecord = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitLink = (e: FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) {
      setError('Select at least one skill record before creating a share link.');
      return;
    }
    createLinkMutation.mutate();
  };

  const copyShareUrl = (token: string) => {
    const url = `${window.location.origin}/passport/shared/${token}`;
    navigator.clipboard?.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(''), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Skill Passport</h1>
          <p className="mt-1 text-sm text-slate-600">
            All records are private by default. You choose which assessment records to include in a
            revocable, expiring share link.
          </p>
        </div>
        <Link to="/candidate/assessments" className="btn-primary text-xs">
          Take an assessment
        </Link>
      </div>

      {error && <ErrorState message={error} />}

      {isLoading ? (
        <LoadingSkeleton rows={3} />
      ) : isError ? (
        <ErrorState message="Could not load Skill Passport." />
      ) : records.length === 0 ? (
        <EmptyState
          title="No skill records added yet"
          description="Complete a General DSA or Company Procedure assessment and click 'Add to Skill Passport'."
          action={
            <Link to="/candidate/assessments" className="btn-primary">
              Go to Assessments
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Your private skill evidence ({records.length})
            </h2>
            {records.map((rec) => {
              const checked = selectedIds.includes(rec._id);
              return (
                <label
                  key={rec._id}
                  className={`card-surface p-4 flex items-start justify-between gap-4 cursor-pointer transition-colors ${
                    checked ? 'border-[#0F4C5C] bg-[#EFF6F7]/40' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRecord(rec._id)}
                      className="mt-1 accent-[#0F4C5C]"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Award className="h-4 w-4 text-[#0F4C5C]" />
                        <span className="font-semibold text-slate-900">{rec.skill}</span>
                        <StatusPill status={rec.category} />
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Lock className="h-3 w-3" /> Private by default
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {rec.assessmentId?.title || 'Assessment'} ·{' '}
                        <span className="font-mono">v{rec.assessmentVersion}</span> ·{' '}
                        {new Date(rec.achievedAt).toLocaleDateString()}
                      </p>
                      <p className="text-xs text-slate-500">{rec.validityNote}</p>
                    </div>
                  </div>
                  {rec.percentage !== undefined && (
                    <span className="font-mono text-base font-bold text-[#0F4C5C] shrink-0">
                      {rec.percentage}%
                    </span>
                  )}
                </label>
              );
            })}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <form onSubmit={handleSubmitLink} className="card-surface p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Share2 className="h-4 w-4 text-[#0F4C5C]" />
                <span>Create revocable share link</span>
              </div>

              <div>
                <label htmlFor="share-label" className="block text-xs font-medium text-slate-700">
                  Link label (e.g. &ldquo;For Northstar Backend Application&rdquo;)
                </label>
                <input
                  id="share-label"
                  type="text"
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="input-field mt-1"
                  placeholder="Backend Intern Applications"
                />
              </div>

              <div>
                <label htmlFor="share-exp" className="block text-xs font-medium text-slate-700">
                  Expires after (days)
                </label>
                <input
                  id="share-exp"
                  type="number"
                  min={1}
                  max={180}
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(e.target.value)}
                  className="input-field mt-1"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={includeProfileSummary}
                  onChange={(e) => setIncludeProfileSummary(e.target.checked)}
                  className="accent-[#0F4C5C]"
                />
                Include name &amp; education summary on shared view
              </label>

              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPreview((p) => !p)}
                  className="btn-secondary w-full text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {showPreview ? 'Hide preview' : `Preview what this reveals (${selectedIds.length})`}
                </button>
              )}

              {showPreview && (
                <div className="rounded-md border border-slate-200 bg-[#F7F8F9] p-3 text-xs space-y-1">
                  <p className="font-semibold text-slate-900">Recipients will see:</p>
                  <ul className="list-disc pl-4 text-slate-600">
                    {includeProfileSummary && <li>Your name &amp; education summary</li>}
                    {records
                      .filter((r) => selectedIds.includes(r._id))
                      .map((r) => (
                        <li key={r._id}>
                          {r.skill}: {r.percentage}% (v{r.assessmentVersion})
                        </li>
                      ))}
                  </ul>
                  <p className="text-[11px] text-slate-500 pt-1">
                    Hidden test cases, unselected records, and email are never exposed.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={createLinkMutation.isPending}
                className="btn-primary w-full"
              >
                {createLinkMutation.isPending ? 'Creating...' : 'Create share link'}
              </button>
            </form>

            {shareLinks.length > 0 && (
              <div className="card-surface p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Your share links</h3>
                <div className="space-y-2.5">
                  {shareLinks.map((link) => {
                    const isRevoked = Boolean(link.revokedAt);
                    return (
                      <div
                        key={link._id}
                        className="rounded-md border border-slate-200 p-3 text-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-slate-900">{link.label}</p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {link.includedRecordIds.length} record(s) · {link.accessCount} views
                              {isRevoked ? ' · REVOKED' : ''}
                            </p>
                          </div>
                          {!isRevoked && (
                            <button
                              type="button"
                              onClick={() => revokeMutation.mutate(link._id)}
                              aria-label="Revoke share link"
                              className="text-red-700 hover:underline inline-flex items-center gap-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Revoke
                            </button>
                          )}
                        </div>
                        {!isRevoked && (
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/passport/shared/${link.token}`}
                              className="text-[#0F4C5C] underline"
                            >
                              Open preview
                            </Link>
                            <button
                              type="button"
                              onClick={() => copyShareUrl(link.token)}
                              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
                            >
                              <Copy className="h-3 w-3" />
                              {copiedToken === link.token ? 'Copied' : 'Copy URL'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
