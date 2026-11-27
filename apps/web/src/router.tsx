import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { ProfileOnboardingPage } from './pages/ProfileOnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { EngineSandboxPage } from './pages/EngineSandboxPage';
import { CreatorStudioPage } from './pages/CreatorStudioPage';
import { VisitorExperiencePage } from './pages/VisitorExperiencePage';
import { JoinExperiencePage } from './pages/JoinExperiencePage';
import { AvatarStudioPage } from './pages/AvatarStudioPage';
import { NotFoundPage } from './pages/NotFoundPage';


export function AppRoutes() {
  return (
    <Routes>
      {/* Public & Authentication Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />

      {/* Public Visitor & Invitation Routes */}
      <Route path="/e/:experienceId" element={<VisitorExperiencePage />} />
      <Route path="/visitor/:experienceId" element={<VisitorExperiencePage />} />
      <Route path="/join" element={<JoinExperiencePage />} />
      <Route path="/join/:code" element={<JoinExperiencePage />} />

      {/* Authenticated Onboarding Route */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute requireCompletedProfile={false}>
            <ProfileOnboardingPage />
          </ProtectedRoute>
        }
      />

      {/* Protected Application Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/templates"
        element={
          <ProtectedRoute>
            <TemplatesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfileSettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/engine-sandbox"
        element={
          <ProtectedRoute>
            <EngineSandboxPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/studio/:experienceId"
        element={
          <ProtectedRoute>
            <CreatorStudioPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/creator/:experienceId"
        element={
          <ProtectedRoute>
            <CreatorStudioPage />
          </ProtectedRoute>
        }
      />

      {/* Avatar Studio */}
      <Route
        path="/avatar-studio"
        element={
          <ProtectedRoute>
            <AvatarStudioPage />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
