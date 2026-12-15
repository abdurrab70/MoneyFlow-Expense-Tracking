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
      <p>MoneyTrack helps you understand where your money comes from and where it goes.</p>
      <h4>Track income and expenses</h4><p>Add salary, freelance income, shopping, bills or other transactions. Your available balance is calculated from all recorded income minus expenses.</p>
      <h4>Cost checklist</h4><p>Enter a title and expected amount in the fixed first row, then press Enter or select the add check button to save it as a pending checklist item. Saving the first row does not create an expense. When the item is actually paid, use the check button on that saved list item to record one linked expense. Uncheck it to remove that linked expense while keeping the checklist item pending. You can edit or delete an item at any time.</p>
      <h4>Recent transactions</h4><p>Your newest transactions appear first. Use All, Income or Expense to filter the list, and Previous / Next to browse six records at a time. Add new is available in the welcome area on small screens and in both places on desktop.</p>
      <h4>Reports and monthly snapshot</h4><p>Use Monthly and Yearly summaries to review income, expenses and net balance. Preview displays the report layout used by PDF and image export, with a single vertical scroll area. The monthly snapshot also shows the share of this month’s income used by expenses.</p>
      <h4>Account and security</h4><p>Use the account menu to review your profile or log out. Forgot Password sends a one-time reset link that expires after 15 minutes.</p>
    </div></Modal>, document.body)}
    {developer && createPortal(<Modal title="Developer Information" onClose={() => setDeveloper(false)}><div className="developer-card"><div className="developer-logo"><img src="/logo.svg" alt="MoneyTrack logo" /></div><strong>MoneyTrack</strong><p>Designed and developed by</p><h3>Md. Abdur Rab</h3><span>React & JavaScript Developer</span></div></Modal>, document.body)}
  </div>;
}
