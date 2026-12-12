import { Navigate, Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { ShieldCheck, Users, ReceiptText, ClipboardList, ArrowLeft } from 'lucide-react';
import { useAdminOverviewQuery, useMeQuery, useLogoutMutation } from '../services/api.js';
import { clearUser } from '../features/auth/authSlice.js';
import { money } from '../utils/money.js';
import UserMenu from '../components/UserMenu.jsx';

export default function AdminDashboard() {
  const { data: me } = useMeQuery();
  const [logout] = useLogoutMutation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  async function signOut() { try { await logout().unwrap(); } catch (error) { toast.error(error.data?.message || 'Could not log out'); } finally { dispatch(clearUser()); navigate('/login', { replace: true }); } }
  const { data, error, isLoading } = useAdminOverviewQuery();
  if (error?.status === 403 || (me?.user && me.user.role !== 'admin')) return <Navigate to="/" replace />;
  if (error?.status === 401) return <Navigate to="/login" replace />;
  const stats = data?.stats;
  const income = stats?.totals?.find((item) => item._id === 'income');
  const expense = stats?.totals?.find((item) => item._id === 'expense');
  return <main className="main-content admin-page">
    <header className="topbar app-header"><div><div className="dashboard-brand"><span className="dashboard-logo-wrap"><img src="/logo.svg" alt=""/></span><span className="muted tiny">MONEYFLOW ADMIN</span></div><h1>Admin dashboard</h1></div><UserMenu user={me?.user} onLogout={signOut} /></header>
    <p className="muted admin-intro">Platform overview and recent account activity. This data is available only to server-authorized administrators.</p>
    {isLoading ? <p className="empty-state">Loading admin data…</p> : <>
      <section className="stats-grid admin-stats">
        <div className="stat-card panel"><div className="stat-top"><span>Total users</span><Users size={18}/></div><strong className="stat-value">{stats?.users ?? 0}</strong></div>
        <div className="stat-card panel"><div className="stat-top"><span>Transactions</span><ReceiptText size={18}/></div><strong className="stat-value">{stats?.transactions ?? 0}</strong></div>
        <div className="stat-card panel"><div className="stat-top"><span>Checklist items</span><ClipboardList size={18}/></div><strong className="stat-value">{stats?.notes ?? 0}</strong></div>
        <div className="stat-card panel"><div className="stat-top"><span>Recorded income</span><ShieldCheck size={18}/></div><strong className="stat-value">{money(income?.total || 0)}</strong></div>
      </section>
      <section className="panel section-panel admin-users"><div className="section-heading"><div><h3>Recent users</h3><p className="muted">Newest accounts on the platform</p></div><Link to="/" className="text-button"><ArrowLeft size={14}/> Back home</Link></div>
        {(data?.recentUsers || []).map((user) => <div className="admin-user-row" key={user._id}><span className="user-menu-avatar">{user.name?.[0]?.toUpperCase()}</span><div><strong>{user.name}</strong><small>{user.email}</small></div><span className="role-pill">{user.role}</span><time>{new Date(user.createdAt).toLocaleDateString()}</time></div>)}
      </section>
      <section className="panel section-panel admin-users"><h3>Financial activity totals</h3><div className="snapshot-grid"><div><span className="muted">Income</span><strong className="positive">{money(income?.total || 0)}</strong></div><div><span className="muted">Expenses</span><strong className="negative">{money(expense?.total || 0)}</strong></div><div><span className="muted">Records</span><strong>{(income?.count || 0) + (expense?.count || 0)}</strong></div></div></section>
    </>}
  </main>;
}
