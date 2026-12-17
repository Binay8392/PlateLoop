import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { Layout } from './components/layout/Layout';
import { LoginPage } from './pages/LoginPage';
import { ProviderDashboardPage } from './pages/ProviderDashboardPage';
import { MyDonationsPage } from './pages/MyDonationsPage';
import { CreateDonationPage } from './pages/CreateDonationPage';
import { DonationDetailPage } from './pages/DonationDetailPage';
import { RecommendedMatchesPage } from './pages/RecommendedMatchesPage';
import { RecipientDashboardPage } from './pages/RecipientDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

/** Protected route wrapper — redirects unauthenticated users to login page */
function ProtectedRoute({ children }: { children: React.JSX.Element }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Layout>{children}</Layout>;
}

/** Dashboard redirect router — routes user based on active role */
function RoleBasedDashboardRedirect() {
  const { currentUserRole } = useAuth();
  if (currentUserRole === 'RECIPIENT') {
    return <Navigate to="/recipient" replace />;
  }
  if (currentUserRole === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }
  return <Navigate to="/dashboard" replace />;
}


export function AppContent() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <RoleBasedDashboardRedirect />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <ProviderDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/donations"
        element={
          <ProtectedRoute>
            <MyDonationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/donations/new"
        element={
          <ProtectedRoute>
            <CreateDonationPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/donations/:id"
        element={
          <ProtectedRoute>
            <DonationDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/donations/:id/matches"
        element={
          <ProtectedRoute>
            <RecommendedMatchesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/recipient"
        element={
          <ProtectedRoute>
            <RecipientDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}
