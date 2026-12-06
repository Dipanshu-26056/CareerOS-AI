import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ErrorState, LoadingSkeleton } from '../../components/StateBlocks';
import { TrustBadge } from '../../components/TrustBadge';
import { ApiError, apiRequest } from '../../lib/api';
import type { CompanyReviewStatus } from '../../lib/types';

interface CompanyDoc {
  _id: string;
  name: string;
  domain: string;
  website: string;
  contactEmail: string;
  industry: string;
  size: string;
  location: string;
  description: string;
  reviewStatus: CompanyReviewStatus;
  reviewNote?: string;
  reviewedAt?: string;
  evidenceSummary?: string;
}

interface ReviewEntry {
  _id: string;
  targetType: string;
  evidenceType: string;
  status: string;
  reason?: string;
  createdAt: string;
}

export function EmployerCompanyPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['employer-company'],
    queryFn: () =>
      apiRequest<{ company: CompanyDoc | null; reviews: ReviewEntry[] }>('/companies/employer/me')
  });

  const company = data?.data.company || null;
  const reviews = data?.data.reviews || [];

  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [website, setWebsite] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [industry, setIndustry] = useState('');
  const [size, setSize] = useState('10-50');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [evidenceNotes, setEvidenceNotes] = useState('');
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (company) {
      setName(company.name);
      setDomain(company.domain);
      setWebsite(company.website);
      setContactEmail(company.contactEmail);
      setIndustry(company.industry);
      setSize(company.size);
      setLocation(company.location);
      setDescription(company.description);
      setEvidenceNotes(company.evidenceSummary || '');
    }
  }, [company]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiRequest('/companies/employer/me', {
        method: company ? 'PATCH' : 'POST',
        body: JSON.stringify({
          name,
          domain,
          website,
          contactEmail,
          industry,
          size,
          location,
          description
        })
      }),
    onSuccess: (res) => {
      setError('');
      setSavedMsg(res.message || 'Company profile saved.');
      queryClient.invalidateQueries({ queryKey: ['employer-company'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to save company.')
  });

  const submitVerifyMutation = useMutation({
    mutationFn: () => {
      if (!company) throw new Error('Save company first');
      return apiRequest(`/companies/${company._id}/verification`, {
        method: 'POST',
        body: JSON.stringify({
          evidenceType: 'domain_check',
          submittedNotes: evidenceNotes
        })
      });
    },
    onSuccess: (res) => {
      setError('');
      setSavedMsg(res.message || 'Submitted for verification.');
      queryClient.invalidateQueries({ queryKey: ['employer-company'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Verification submit failed.')
  });

  if (isLoading) return <LoadingSkeleton rows={3} />;

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  const handleVerify = (e: FormEvent) => {
    e.preventDefault();
    submitVerifyMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company Profile &amp; Verification</h1>
          <p className="mt-1 text-sm text-slate-600">
            Submit domain and recruiter ownership evidence so trust reviewers can inspect your
            organization.
          </p>
        </div>
        {company && <TrustBadge kind="company" status={company.reviewStatus} />}
      </div>

      {error && <ErrorState message={error} />}
      {savedMsg && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          {savedMsg}
        </div>
      )}

      {company?.reviewNote && (
        <div className="rounded-md border border-slate-200 bg-white p-4 text-xs text-slate-700">
          <strong className="text-slate-900">Latest reviewer note: </strong>
          {company.reviewNote}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="lg:col-span-7 card-surface p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Organization details</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="c-name" className="block text-xs font-medium text-slate-700">
                Company name
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="c-domain" className="block text-xs font-medium text-slate-700">
                Official domain (e.g. northstar.io)
              </label>
              <input
                id="c-domain"
                type="text"
                required
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="c-web" className="block text-xs font-medium text-slate-700">
                Website URL
              </label>
              <input
                id="c-web"
                type="url"
                required
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="block text-xs font-medium text-slate-700">
                Recruiting contact email
              </label>
              <input
                id="c-email"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="c-ind" className="block text-xs font-medium text-slate-700">
                Industry
              </label>
              <input
                id="c-ind"
                type="text"
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="c-size" className="block text-xs font-medium text-slate-700">
                Team size
              </label>
              <input
                id="c-size"
                type="text"
                required
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="input-field mt-1"
              />
            </div>
          </div>

          <div>
            <label htmlFor="c-loc" className="block text-xs font-medium text-slate-700">
              Headquarters / Location
            </label>
            <input
              id="c-loc"
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="input-field mt-1"
            />
          </div>

          <div>
            <label htmlFor="c-desc" className="block text-xs font-medium text-slate-700">
              About your company (min 20 chars)
            </label>
            <textarea
              id="c-desc"
              rows={4}
              required
              minLength={20}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field mt-1"
            />
          </div>

          <button type="submit" disabled={saveMutation.isPending} className="btn-primary">
            {saveMutation.isPending
              ? 'Saving...'
              : company
                ? 'Update company profile'
                : 'Create company profile'}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-4">
          {company && (
            <form onSubmit={handleVerify} className="card-surface p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-[#0F4C5C]" />
                <span>Submit verification evidence</span>
              </div>
              <p className="text-xs text-slate-600">
                Describe how a reviewer can verify your domain and recruiter authorization (official
                careers page, domain email, public registry).
              </p>
              <textarea
                rows={4}
                required
                minLength={10}
                value={evidenceNotes}
                onChange={(e) => setEvidenceNotes(e.target.value)}
                placeholder="Example: Official recruiter email matches company domain and team page lists hiring contact..."
                className="input-field text-xs"
              />
              <button
                type="submit"
                disabled={submitVerifyMutation.isPending}
                className="btn-primary w-full text-xs"
              >
                {submitVerifyMutation.isPending ? 'Submitting...' : 'Submit for reviewer check'}
              </button>
            </form>
          )}

          {reviews.length > 0 && (
            <div className="card-surface p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900">Review history</h3>
              <div className="divide-y divide-slate-100 text-xs">
                {reviews.map((rev) => (
                  <div key={rev._id} className="py-2 space-y-0.5">
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-800 capitalize">
                        {rev.status.replace(/_/g, ' ')}
                      </span>
                      <span className="font-mono text-slate-400">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {rev.reason && <p className="text-slate-600">{rev.reason}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
