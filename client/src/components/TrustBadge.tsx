import { Info, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { COMPANY_TRUST_META, JOB_STATUS_META, type TrustExplanation } from '../lib/trustLabels';
import type { CompanyReviewStatus, JobStatus } from '../lib/types';

const TONE_CLASSES: Record<TrustExplanation['tone'], string> = {
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  teal: 'bg-teal-50 text-teal-800 border-teal-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-800 border-red-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200'
};

export function TrustBadge({
  kind,
  status,
  dateLabel
}: {
  kind: 'company' | 'job';
  status: CompanyReviewStatus | JobStatus;
  dateLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  const meta =
    kind === 'company'
      ? COMPANY_TRUST_META[status as CompanyReviewStatus]
      : JOB_STATUS_META[status as JobStatus];

  if (!meta) return null;

  const Icon =
    meta.tone === 'emerald' || meta.tone === 'teal'
      ? ShieldCheck
      : meta.tone === 'amber' || meta.tone === 'red'
        ? ShieldAlert
        : Info;

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[meta.tone]} hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/30`}
        aria-expanded={open}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span>
          {meta.label}
          {dateLabel ? ` · ${dateLabel}` : ''}
        </span>
        <Info className="h-3 w-3 opacity-60" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Verification explanation"
          className="absolute left-0 z-30 mt-1.5 w-72 rounded-lg border border-[#D0D5DD] bg-white p-3 text-left text-xs shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
            <span className="font-semibold text-slate-900">{meta.label}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              Close
            </button>
          </div>
          <p className="mt-2 text-slate-700 leading-relaxed">
            <span className="font-semibold text-slate-900">What this means: </span>
            {meta.meaning}
          </p>
          <p className="mt-1.5 text-slate-600 leading-relaxed">
            <span className="font-semibold text-slate-800">What it does not guarantee: </span>
            {meta.doesNotGuarantee}
          </p>
        </div>
      )}
    </div>
  );
}
