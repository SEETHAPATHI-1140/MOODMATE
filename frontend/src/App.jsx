import React, { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout.jsx";
import { useAuth } from "./context/AuthContext.jsx";

const AboutPage = lazy(() => import("./pages/AboutPage.jsx"));
const CompleteProfilePage = lazy(() => import("./pages/CompleteProfilePage.jsx"));
const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx"));
const EmotionDetectPage = lazy(() => import("./pages/EmotionDetectPage.jsx"));
const JournalPage = lazy(() => import("./pages/JournalPage.jsx"));
const LandingPage = lazy(() => import("./pages/LandingPage.jsx"));
const LearningCenterPage = lazy(() => import("./pages/LearningCenterPage.jsx"));
const LoginPage = lazy(() => import("./pages/LoginPage.jsx"));
const ManagementPage = lazy(() => import("./pages/ManagementPage.jsx"));
const ProgressPage = lazy(() => import("./pages/ProgressPage.jsx"));
const QuizPage = lazy(() => import("./pages/QuizPage.jsx"));
const SettingsPage = lazy(() => import("./pages/SettingsPage.jsx"));
const SignUpPage = lazy(() => import("./pages/SignUpPage.jsx"));

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-[var(--mm-bg)] text-slate-600 dark:text-slate-300">
      <div className="flex items-center gap-3 text-sm font-medium">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-sky-500 border-t-transparent" />
        Loading…
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/about-public" element={<AboutPage isPublic />} />
        <Route
          path="/complete-profile"
          element={
            <ProtectedRoute>
              <CompleteProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/detect" element={<EmotionDetectPage />} />
          <Route path="/learn" element={<LearningCenterPage />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/manage" element={<ManagementPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/about" element={<AboutPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
