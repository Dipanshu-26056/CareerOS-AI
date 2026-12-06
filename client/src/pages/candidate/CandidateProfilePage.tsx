import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog, ErrorState } from '../../components/StateBlocks';
import { useAuth } from '../../features/auth/AuthContext';
import { ApiError, apiRequest } from '../../lib/api';
import type { SafeUser } from '../../lib/types';

export function CandidateProfilePage() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [skillsText, setSkillsText] = useState((user?.skills || []).join(', '));
  const [interestsText, setInterestsText] = useState((user?.interests || []).join(', '));
  const [institution, setInstitution] = useState(user?.education?.institution || '');
  const [degree, setDegree] = useState(user?.education?.degree || '');
  const [fieldOfStudy, setFieldOfStudy] = useState(user?.education?.fieldOfStudy || '');
  const [graduationYear, setGraduationYear] = useState(
    user?.education?.graduationYear ? String(user.education.graduationYear) : ''
  );
  const [resumeLink, setResumeLink] = useState(user?.resumeLink || '');
  const [bio, setBio] = useState(user?.bio || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    setSaving(true);
    try {
      const payload = {
        name,
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        interests: interestsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        bio,
        resumeLink: resumeLink.trim(),
        education: {
          institution: institution.trim() || undefined,
          degree: degree.trim() || undefined,
          fieldOfStudy: fieldOfStudy.trim() || undefined,
          graduationYear: graduationYear ? Number(graduationYear) : undefined
        }
      };
      const res = await apiRequest<{ user: SafeUser }>('/me', {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      setUser(res.data.user);
      setSavedMsg('Profile saved. Self-reported skills will inform your prep plans.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await apiRequest('/me', { method: 'DELETE' });
      await logout();
      navigate('/');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Candidate Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Resume links are optional. Skills entered here are marked as self-reported until backed
          by an assessment in your Skill Passport.
        </p>
      </div>

      {error && <ErrorState message={error} />}
      {savedMsg && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card-surface p-6 space-y-4">
        <div>
          <label htmlFor="prof-name" className="block text-sm font-medium text-slate-800">
            Full name
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field mt-1"
          />
        </div>

        <div>
          <label htmlFor="prof-skills" className="block text-sm font-medium text-slate-800">
            Self-reported skills (comma-separated)
          </label>
          <input
            id="prof-skills"
            type="text"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="TypeScript, React, Node.js, MongoDB"
            className="input-field mt-1"
          />
        </div>

        <div>
          <label htmlFor="prof-interests" className="block text-sm font-medium text-slate-800">
            Role interests (comma-separated)
          </label>
          <input
            id="prof-interests"
            type="text"
            value={interestsText}
            onChange={(e) => setInterestsText(e.target.value)}
            placeholder="Backend Engineering, Developer Tooling"
            className="input-field mt-1"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-inst" className="block text-sm font-medium text-slate-800">
              Institution
            </label>
            <input
              id="prof-inst"
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="input-field mt-1"
            />
          </div>
          <div>
            <label htmlFor="prof-degree" className="block text-sm font-medium text-slate-800">
              Degree
            </label>
            <input
              id="prof-degree"
              type="text"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="B.Tech / B.Sc"
              className="input-field mt-1"
            />
          </div>
          <div>
            <label htmlFor="prof-field" className="block text-sm font-medium text-slate-800">
              Field of study
            </label>
            <input
              id="prof-field"
              type="text"
              value={fieldOfStudy}
              onChange={(e) => setFieldOfStudy(e.target.value)}
              placeholder="Computer Science"
              className="input-field mt-1"
            />
          </div>
          <div>
            <label htmlFor="prof-grad" className="block text-sm font-medium text-slate-800">
              Graduation year
            </label>
            <input
              id="prof-grad"
              type="number"
              min={1990}
              max={2035}
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              className="input-field mt-1"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-resume" className="block text-sm font-medium text-slate-800">
            Optional resume URL
          </label>
          <input
            id="prof-resume"
            type="url"
            value={resumeLink}
            onChange={(e) => setResumeLink(e.target.value)}
            placeholder="https://..."
            className="input-field mt-1"
          />
        </div>

        <div>
          <label htmlFor="prof-bio" className="block text-sm font-medium text-slate-800">
            Short bio
          </label>
          <textarea
            id="prof-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="input-field mt-1"
          />
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </form>

      <div className="card-surface border-red-200 p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-red-900">Data removal &amp; account deletion</h2>
          <p className="text-xs text-slate-600">
            Deactivates your account and clears personal profile fields from active records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDeleteDialogOpen(true)}
          className="btn-danger text-xs shrink-0"
        >
          Delete account
        </button>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Delete your account?"
        description="This will clear your personal profile fields and sign you out immediately."
        confirmLabel="Yes, delete account"
        danger
        loading={deleting}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteAccount}
      />
    </div>
  );
}
