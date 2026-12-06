import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorState } from '../components/StateBlocks';
import { useAuth } from '../features/auth/AuthContext';
import { ApiError, apiRequest } from '../lib/api';
import type { SafeUser } from '../lib/types';

export function RegisterPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'candidate' | 'employer'>('candidate');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: SafeUser }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role })
      });
      setUser(res.data.user);
      navigate(role === 'employer' ? '/employer/company' : '/candidate/profile', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="card-surface p-6 sm:p-8">
        <h1 className="text-xl font-bold text-slate-900">Create your CareerOS account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose your role to explore internships or manage reviewed listings.
        </p>

        {error && (
          <div className="mt-4">
            <ErrorState message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">Account role</span>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'candidate', title: 'Candidate', sub: 'Find & prepare for roles' },
                  { id: 'employer', title: 'Employer', sub: 'Post & assess applicants' }
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRole(item.id)}
                  className={`rounded-md border p-3 text-left transition-colors ${
                    role === item.id
                      ? 'border-[#0F4C5C] bg-[#EFF6F7] text-[#0F4C5C]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="block text-sm font-semibold">{item.title}</span>
                  <span className="block text-xs opacity-80">{item.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-slate-800">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field mt-1"
              placeholder="Aarav Kulkarni"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-slate-800">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field mt-1"
              placeholder="you@university.edu"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-slate-800">
              Password (minimum 8 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field mt-1"
              placeholder="At least 8 characters"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#0F4C5C] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
