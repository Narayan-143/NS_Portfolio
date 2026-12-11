import React from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { AdminProvider, useAdmin } from '../admin/AdminContext';
import AdminShell from '../admin/components/AdminShell';
import LoginPage from '../admin/pages/LoginPage';
import DashboardPage from '../admin/pages/DashboardPage';
import PersonalInfoPage from '../admin/pages/PersonalInfoPage';
import AboutPage from '../admin/pages/AboutPage';
import HeroPage from '../admin/pages/HeroPage';
import CollectionPage from '../admin/pages/CollectionPages';
import ContactPage from '../admin/pages/ContactPage';
import SettingsPage from '../admin/pages/SettingsPage';
import PublishingPage from '../admin/pages/PublishingPage';
import HistoryPage from '../admin/pages/HistoryPage';
import PreviewPage from '../admin/pages/PreviewPage';

function AdminLoading({ message = 'Checking your session…' }) {
  return <main className="flex min-h-screen items-center justify-center bg-chocolate-950 px-5 text-cream"><div className="flex items-center gap-3 text-sm text-cream/65"><LoaderCircle className="h-5 w-5 animate-spin text-burnt" />{message}</div></main>;
}

function AdminIndex() {
  const { authStatus } = useAdmin();
  if (authStatus === 'checking') return <AdminLoading />;
  if (authStatus === 'authenticated') return <Navigate to="/admin/dashboard" replace />;
  return <LoginPage />;
}

function LoginRoute() {
  const { authStatus } = useAdmin();
  if (authStatus === 'checking') return <AdminLoading />;
  if (authStatus === 'authenticated') return <Navigate to="/admin/dashboard" replace />;
  return <LoginPage />;
}

function RequireAdmin() {
  const { authStatus, loadingDraft, snapshot, refreshDraft, bootstrapError, draftRefreshError } = useAdmin();
  if (authStatus === 'checking') return <AdminLoading />;
  if (authStatus !== 'authenticated') return <Navigate to="/admin" replace />;
  if (loadingDraft) return <AdminLoading message="Loading your saved draft…" />;
  if (!snapshot) return <main className="flex min-h-screen items-center justify-center bg-chocolate-950 p-5 text-cream"><div className="max-w-md rounded-2xl border border-cream/10 bg-chocolate-900 p-6 text-center"><h1 className="font-bold">Draft is unavailable</h1><p role="alert" className="mt-2 text-sm text-cream/55">{draftRefreshError || bootstrapError || 'The API could not load the current draft.'}</p><button onClick={() => refreshDraft().catch(() => {})} className="mt-4 min-h-10 rounded-lg bg-burnt px-4 text-sm font-bold">Retry</button></div></main>;
  return <Outlet />;
}

function AdminRoutes() {
  return <Routes>
    <Route index element={<AdminIndex />} />
    <Route path="login" element={<LoginRoute />} />
    <Route element={<RequireAdmin />}>
      <Route element={<AdminShell />}>
        <Route path="preview" element={<PreviewPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="personal-info" element={<PersonalInfoPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="hero" element={<HeroPage />} />
        <Route path="projects" element={<CollectionPage section="projects" />} />
        <Route path="skills" element={<CollectionPage section="skills" />} />
        <Route path="experience" element={<CollectionPage section="experience" />} />
        <Route path="education" element={<CollectionPage section="education" />} />
        <Route path="certifications" element={<CollectionPage section="certifications" />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="publishing" element={<PublishingPage />} />
        <Route path="history" element={<HistoryPage />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/admin" replace />} />
  </Routes>;
}

export function Admin() {
  return <AdminProvider><AdminRoutes /></AdminProvider>;
}

export default Admin;
