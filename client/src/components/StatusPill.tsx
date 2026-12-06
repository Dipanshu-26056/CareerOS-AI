export function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    applied: 'bg-slate-100 text-slate-700 border-slate-200',
    viewed: 'bg-sky-50 text-sky-800 border-sky-200',
    shortlisted: 'bg-teal-50 text-teal-800 border-teal-200',
    interview: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    offer: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    rejected: 'bg-red-50 text-red-800 border-red-200',
    withdrawn: 'bg-slate-100 text-slate-500 border-slate-200',
    general_dsa: 'bg-[#EFF6F7] text-[#0F4C5C] border-[#BBD8DF]',
    company_procedure: 'bg-amber-50 text-amber-900 border-amber-200'
  };

  const labels: Record<string, string> = {
    general_dsa: 'General DSA Codebase',
    company_procedure: 'Company Procedure'
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {labels[status] || status.replace(/_/g, ' ')}
    </span>
  );
}
