import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ErrorState } from '../components/StateBlocks';
import { useAuth } from '../features/auth/AuthContext';
import { ApiError, apiRequest } from '../lib/api';
import type { SafeUser } from '../lib/types';

export function LoginPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;

  const submitLogin = async (loginEmail: string, loginPass: string) => {
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: SafeUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPass })
      });
      setUser(res.data.user);
      if (from) {
        navigate(from, { replace: true });
      } else if (res.data.user.role === 'employer') {
        navigate('/employer/jobs', { replace: true });
      } else if (res.data.user.role === 'admin') {
        navigate('/admin/queue', { replace: true });
      } else {
        navigate('/candidate/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitLogin(email, password);
  };

  return (
    <div className="mx-auto max-w-md py-8 space-y-6">
      <div className="card-surface p-6 sm:p-8">
        <h1 className="text-xl font-bold text-slate-900">Sign in to CareerOS</h1>
        <p className="mt-1 text-sm text-slate-600">
          Access your candidate workspace, recruiter pipeline, or trust review queue.
        </p>

        {error && (
          <div className="mt-4">
            <ErrorState message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-slate-800">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field mt-1"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-800">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field mt-1"
              placeholder="••••••••"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-600">
          New here?{' '}
          <Link to="/register" className="font-medium text-[#0F4C5C] hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      <div className="card-surface p-4 space-y-2 bg-[#F7F8F9]">
        <p className="text-xs font-semibold text-slate-700">
          Seeded demo accounts (after running <code className="font-mono">npm run seed</code>)
        </p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          {[
            { label: 'Candidate', email: 'candidate@demo.careeros.local' },
            { label: 'Employer', email: 'employer@demo.careeros.local' },
            { label: 'Reviewer', email: 'reviewer@demo.careeros.local' }
          ].map((demo) => (
            <button
              key={demo.email}
              type="button"
              onClick={() => {
                setEmail(demo.email);
                setPassword('DemoPass123!');
              }}
              className="rounded border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs hover:border-[#0F4C5C]"
            >
              <span className="block font-semibold text-slate-900">{demo.label}</span>
              <span className="block truncate font-mono text-[10px] text-slate-500">
                Fill credentials
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
