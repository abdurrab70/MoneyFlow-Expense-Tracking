import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { ChevronDown, LogOut, BookOpen, Code2, ShieldCheck } from 'lucide-react';
import Modal from './Modal.jsx';

export default function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const [guide, setGuide] = useState(false);
  const [developer, setDeveloper] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const handleOutsidePointer = (event) => {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handleOutsidePointer);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);
  useEffect(() => {
    const showGuide = () => setGuide(true);
    const showDeveloper = () => setDeveloper(true);
    document.addEventListener('moneyflow:guide', showGuide);
    document.addEventListener('moneyflow:developer', showDeveloper);
    return () => { document.removeEventListener('moneyflow:guide', showGuide); document.removeEventListener('moneyflow:developer', showDeveloper); };
  }, []);
  if (!user) return null;
  return <div className="user-menu-wrap" ref={menuRef}>
    <button className="user-menu-trigger" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
      <span className="user-menu-avatar">{user?.name?.[0]?.toUpperCase() || 'M'}</span>
      <span className="user-menu-name">{user?.name || 'Account'}</span><ChevronDown size={16}/>
    </button>
    {open && <>
      <div className="user-menu-panel">
        <div className="user-menu-profile"><strong>{user?.name}</strong><span>{user?.email}</span></div>
        {user?.role === 'admin' && <Link to="/admin" onClick={() => setOpen(false)}><ShieldCheck size={16}/> Admin dashboard</Link>}
        <button onClick={() => { setGuide(true); setOpen(false); }}><BookOpen size={16}/> User guide</button>
        <button onClick={() => { setDeveloper(true); setOpen(false); }}><Code2 size={16}/> Developer Information</button>
        <button className="menu-logout" onClick={() => { onLogout(); setOpen(false); }}><LogOut size={16}/> Logout</button>
      </div>
    </>}
    {guide && createPortal(<Modal title="MoneyTrack user guide" onClose={() => setGuide(false)}><div className="guide-content">
      <p>Keep your income, expenses and planned costs together in one place.</p>
      <h4>Track income and expenses</h4><p>Add salary, freelance income, shopping, bills or other transactions. Your available balance is calculated from all recorded income minus expenses.</p>
      <h4>Cost checklist</h4><p>Add a title and amount in the first row, then save it. The item stays on your list until you mark it as paid. That action records the expense; marking it pending again removes the linked expense. You can edit or delete saved items whenever you need to.</p>
      <h4>Recent transactions</h4><p>The newest entries appear first. Filter by All, Income or Expense, then use Prev and Next to move through the list. Each page shows up to ten transactions.</p>
      <h4>Reports and monthly snapshot</h4><p>Choose Monthly or Yearly to review your totals. Preview uses the same layout as the PDF and image exports. The monthly snapshot also shows how much of this month’s income has gone toward expenses.</p>
      <h4>Account and security</h4><p>Use the account menu to review your profile or log out. Forgot Password sends a one-time reset link that expires after 15 minutes.</p>
    </div></Modal>, document.body)}
    {developer && createPortal(<Modal title="Developer Information" onClose={() => setDeveloper(false)}><div className="developer-card"><div className="developer-logo"><img src="/logo.svg" alt="MoneyTrack logo" /></div><strong>MoneyTrack</strong><p>Designed and developed by</p><h3>Md. Abdur Rab</h3><span>React & JavaScript Developer</span></div></Modal>, document.body)}
  </div>;
}
