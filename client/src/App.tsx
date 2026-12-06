import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './features/auth/AuthContext';
import { AdminQueuePage } from './pages/admin/AdminQueuePage';
import { AssessmentsPage } from './pages/candidate/AssessmentsPage';
import { CandidateApplicationsPage } from './pages/candidate/CandidateApplicationsPage';
import { CandidateDashboardPage } from './pages/candidate/CandidateDashboardPage';
import { CandidateProfilePage } from './pages/candidate/CandidateProfilePage';
import { MockInterviewPage } from './pages/candidate/MockInterviewPage';
import { PrepPlanPage } from './pages/candidate/PrepPlanPage';
import { RoleAnalyzerPage } from './pages/candidate/RoleAnalyzerPage';
import { SkillPassportPage } from './pages/candidate/SkillPassportPage';
import { CompanyProfilePage } from './pages/CompanyProfilePage';
import { EmployerApplicantsPage } from './pages/employer/EmployerApplicantsPage';
import { EmployerAssessmentsPage } from './pages/employer/EmployerAssessmentsPage';
import { EmployerCompanyPage } from './pages/employer/EmployerCompanyPage';
import { EmployerJobsPage } from './pages/employer/EmployerJobsPage';
import { JobDetailPage } from './pages/JobDetailPage';
import { JobsPage } from './pages/JobsPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { SharedPassportPage } from './pages/SharedPassportPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 20_000,
      refetchOnWindowFocus: false
    }
  }
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/jobs" element={<JobsPage />} />
              <Route path="/jobs/:id" element={<JobDetailPage />} />
              <Route path="/companies/:id" element={<CompanyProfilePage />} />
              <Route path="/passport/shared/:token" element={<SharedPassportPage />} />

              {/* Candidate routes */}
              <Route
                path="/candidate/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <CandidateDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/profile"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <CandidateProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/applications"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <CandidateApplicationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/analyzer"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <RoleAnalyzerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/prep-plan"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <PrepPlanPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/assessments"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <AssessmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/passport"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <SkillPassportPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/mock-interview"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <MockInterviewPage />
                  </ProtectedRoute>
                }
              />

              {/* Employer routes */}
              <Route
                path="/employer/company"
                element={
                  <ProtectedRoute allowedRoles={['employer']}>
                    <EmployerCompanyPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/employer/jobs"
                element={
                  <ProtectedRoute allowedRoles={['employer']}>
                    <EmployerJobsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/employer/jobs/:jobId/applicants"
                element={
                  <ProtectedRoute allowedRoles={['employer', 'admin']}>
                    <EmployerApplicantsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/employer/assessments"
                element={
                  <ProtectedRoute allowedRoles={['employer']}>
                    <EmployerAssessmentsPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin / Trust reviewer routes */}
              <Route
                path="/admin/queue"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminQueuePage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
