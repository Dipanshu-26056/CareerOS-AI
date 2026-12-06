import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Briefcase, LogOut, Menu, Shield, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { apiRequest } from '../lib/api';

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiRequest<{ notifications: NotificationItem[] }>('/me/notifications'),
    enabled: Boolean(user),
    refetchInterval: 45000
  });

  const notifications = notifData?.data.notifications || [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = async (id: string, link?: string) => {
    await apiRequest(`/me/notifications/${id}/read`, { method: 'PATCH' });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    setNotifOpen(false);
    if (link) navigate(link);
  };

  const handleLogout = async () => {
    await logout();
    queryClient.clear();
    navigate('/');
  };

  const navLinks = !user
    ? [
        { to: '/jobs', label: 'Internships' },
        { to: '/login', label: 'Sign in' }
      ]
    : user.role === 'candidate'
      ? [
          { to: '/candidate/dashboard', label: 'Dashboard' },
          { to: '/jobs', label: 'Internships' },
          { to: '/candidate/analyzer', label: 'Role Analyzer' },
          { to: '/candidate/prep-plan', label: 'Prep Plan' },
          { to: '/candidate/assessments', label: 'Assessments' },
          { to: '/candidate/passport', label: 'Skill Passport' },
          { to: '/candidate/mock-interview', label: 'Mock Interview' },
          { to: '/candidate/applications', label: 'Applications' }
        ]
      : user.role === 'employer'
        ? [
            { to: '/employer/company', label: 'Company & Trust' },
            { to: '/employer/jobs', label: 'Listings & Applicants' },
            { to: '/employer/assessments', label: 'Company Assessments' },
            { to: '/jobs', label: 'Marketplace' }
          ]
        : [
            { to: '/admin/queue', label: 'Trust Review Queue' },
            { to: '/jobs', label: 'Live Listings' }
          ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E5E9] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 text-slate-900">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0F4C5C] text-white">
              <Briefcase className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight">CareerOS</span>
            <span className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 sm:inline">
              MERN+AI
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EFF6F7] text-[#0F4C5C]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((p) => !p)}
                  aria-label="Notifications"
                  className="relative rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0F4C5C] px-1 text-[10px] font-semibold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-lg border border-[#D0D5DD] bg-white p-2 shadow-lg z-50">
                    <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100">
                      <span className="text-xs font-semibold text-slate-900">Notifications</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-slate-400 hover:text-slate-700"
                      >
                        Close
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-center text-xs text-slate-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => markRead(n._id, n.link)}
                            className={`w-full text-left px-2.5 py-2 hover:bg-slate-50 ${
                              !n.read ? 'bg-[#EFF6F7]/50' : ''
                            }`}
                          >
                            <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                            <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {user.role === 'candidate' && (
                <Link
                  to="/candidate/profile"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <span>{user.name.split(' ')[0]}</span>
                </Link>
              )}

              {user.role === 'admin' && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                  <Shield className="h-3.5 w-3.5 text-[#0F4C5C]" />
                  Reviewer
                </span>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn-secondary py-1.5 px-3 text-xs">
                Sign in
              </Link>
              <Link to="/register" className="btn-primary py-1.5 px-3 text-xs">
                Create account
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Toggle menu"
            className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden space-y-1">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block rounded-md px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-[#EFF6F7] text-[#0F4C5C]' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
