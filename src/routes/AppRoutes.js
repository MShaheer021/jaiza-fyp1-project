import { Routes, Route, useLocation } from 'react-router-dom';
import PublicLayout from '../components/layout/PublicLayout';
import HomePage from '../pages/HomePage';
import BusinessProfilePage from '../pages/BusinessProfilePage';
import AuthPage from '../pages/AuthPage';
import ReviewPage from '../pages/ReviewPage';
import BusinessRegisterPage from '../pages/BusinessRegisterPage';
import DashboardPage from '../pages/DashboardPage';
import UserPreferencesPage from '../pages/UserPreferencesPage';
import AdminPage from '../pages/AdminPage';
import ClaimPage from '../pages/ClaimPage';
import HelpPage from '../pages/HelpPage';
import NotFoundPage from '../pages/NotFoundPage';
import { useApp } from '../context/AppContext';
export default function AppRoutes() {
  const {
    settings,
    session
  } = useApp();
  const location = useLocation();
  const adminRoute = location.pathname.startsWith('/admin');
  if (settings.maintenanceMode && !adminRoute && session?.role !== 'admin') return <Maintenance />;
  return <Routes><Route element={<PublicLayout />}><Route path="/" element={<HomePage />} /><Route path="/business/:businessId" element={<BusinessProfilePage />} /><Route path="/write-review" element={<ReviewPage />} /><Route path="/business/register" element={<BusinessRegisterPage />} /><Route path="/business/:businessId/claim" element={<ClaimPage />} /><Route path="/user/preferences" element={<UserPreferencesPage />} /><Route path="/user/dashboard" element={<DashboardPage role="user" />} /><Route path="/owner/dashboard" element={<DashboardPage role="owner" />} /><Route path="/help" element={<HelpPage />} /></Route><Route path="/sign-in" element={<AuthPage mode="signin" />} /><Route path="/sign-up" element={<AuthPage mode="signup" />} /><Route path="/admin/dashboard" element={<AdminPage view="dashboard" />} /><Route path="/admin/reviews" element={<AdminPage view="reviews" />} /><Route path="/admin/business-verifications" element={<AdminPage view="claims" />} /><Route path="/admin/users" element={<AdminPage view="users" />} /><Route path="/admin/reports" element={<AdminPage view="reports" />} /><Route path="/admin/settings" element={<AdminPage view="settings" />} /><Route path="*" element={<NotFoundPage />} /></Routes>;
}
function Maintenance() {
  const {
    settings
  } = useApp();
  return <main style={{
    minHeight: '100vh',
    display: 'grid',
    placeItems: 'center',
    padding: '1.5rem',
    background: 'var(--color-bg)'
  }}>
      <section style={{
      maxWidth: 560,
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 16,
      padding: '2rem',
      textAlign: 'center'
    }}>
        <h1 style={{
        marginTop: 0
      }}>Maintenance Mode</h1>
        <p style={{
        color: 'var(--color-muted)'
      }}>The platform is temporarily unavailable while administrators update the experience.</p>
        <p style={{
        color: 'var(--color-muted)'
      }}>{settings.contactEmail} · {settings.supportPhone}</p>
      </section>
    </main>;
}
