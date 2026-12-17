import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useMeQuery } from './services/api.js';
import AuthPage from './pages/AuthPage.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import LoansPage from './pages/LoansPage.jsx';

function ProtectedRoute({ children }) {
  const { data, isLoading } = useMeQuery();

  if (isLoading) {
    return (
      <div className="loading-screen">
        <img className="loading-logo" src="/logo.svg" alt=""/>
        <strong>MoneyTrack</strong>
        <span className="muted">Getting things ready…</span>
      </div>
    );
  }

  return data?.user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/" element={<Dashboard />} />
      <Route path="/loans" element={<LoansPage />} />
      <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
