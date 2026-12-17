import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, HandCoins, Plus, RotateCcw, Trash2, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import AppHeader from '../components/AppHeader.jsx';
import AppFooter from '../components/AppFooter.jsx';
import { useMeQuery, useLogoutMutation, useLoansQuery, useAddLoanMutation, useAddLoanRepaymentMutation, useDeleteLoanMutation } from '../services/api.js';
import { clearUser } from '../features/auth/authSlice.js';
import { useDispatch } from 'react-redux';
import { formatAmount } from '../utils/money.js';

const today = () => new Date().toLocaleDateString('en-CA');
const inputClass = '!w-full !rounded-lg !border !border-[#414957] !bg-[#22262E] !px-3 !py-2.5 !text-[13px] !text-[#D8DEE9] placeholder:!text-[#778293] focus:!border-[#90D5FF] focus:!outline-none';
const labelClass = '!mb-1.5 !block !text-[11px] !font-medium !text-[#A0A9B8]';

export default function LoansPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { data: meData, isLoading: authLoading } = useMeQuery();
  const user = meData?.user;
  const { data, isLoading } = useLoansQuery(undefined, { skip: !user });
  const [addLoan, { isLoading: saving }] = useAddLoanMutation();
  const [addRepayment] = useAddLoanRepaymentMutation();
  const [deleteLoan] = useDeleteLoanMutation();
  const [logout] = useLogoutMutation();
  const [direction, setDirection] = useState('lent');
  const [filter, setFilter] = useState('all');
  const [repaying, setRepaying] = useState(null);
  const [repaymentAmount, setRepaymentAmount] = useState('');
  const [repaymentDate, setRepaymentDate] = useState(today());
  const [form, setForm] = useState({ person: '', amount: '', date: today(), dueDate: '', note: '' });
  const loans = data?.loans || [];
  const totals = useMemo(() => loans.reduce((acc, loan) => {
    const outstanding = Number(loan.outstanding || 0);
    if (loan.direction === 'lent') { acc.toReceive += outstanding; acc.lent += loan.amount; }
    else { acc.toReturn += outstanding; acc.borrowed += loan.amount; }
    return acc;
  }, { toReceive: 0, toReturn: 0, lent: 0, borrowed: 0 }), [loans]);
  const visible = loans.filter((loan) => filter === 'all' || loan.direction === filter);

  async function signOut() {
    try { await logout().unwrap(); } catch (error) { toast.error(error.data?.message || 'Could not sign out'); }
    dispatch(clearUser()); navigate('/login', { replace: true });
  }

  async function submitLoan(event) {
    event.preventDefault();
    try {
      await addLoan({ ...form, direction, amount: Number(form.amount), dueDate: form.dueDate || undefined }).unwrap();
      setForm({ person: '', amount: '', date: today(), dueDate: '', note: '' });
      toast.success(direction === 'lent' ? 'Lending record added' : 'Borrowing record added');
    } catch (error) { toast.error(error.data?.message || 'Could not save this record'); }
  }

  async function submitRepayment(event, loan) {
    event.preventDefault();
    try {
      await addRepayment({ id: loan._id, amount: Number(repaymentAmount), date: repaymentDate }).unwrap();
      setRepaying(null); setRepaymentAmount(''); toast.success('Repayment recorded');
    } catch (error) { toast.error(error.data?.message || 'Could not record repayment'); }
  }

  async function removeLoan(loan) {
    if (!window.confirm(`Delete this ${loan.direction === 'lent' ? 'lending' : 'borrowing'} record and its payment history?`)) return;
    try { await deleteLoan(loan._id).unwrap(); toast.success('Record deleted'); }
    catch (error) { toast.error(error.data?.message || 'Could not delete record'); }
  }

  if (authLoading) return <div className="loading-screen"><img className="loading-logo" src="/logo.svg" alt=""/><strong>MoneyTrack</strong><span className="muted">Getting things ready…</span></div>;
  if (!user) return <div className="app-shell"><main className="main-content"><AppHeader onLogin={() => navigate('/login')} /><section className="!my-16 !text-center"><h2 className="!text-xl !font-semibold !text-[#D8DEE9]">Sign in to manage loans</h2><p className="!mt-2 !text-sm !text-[#A0A9B8]">Your lending and borrowing records are private to your account.</p><Link to="/login" className="primary-button compact !mt-4 !inline-flex">Login</Link></section><AppFooter /></main></div>;

  return (
    <div className="app-shell">
      <main className="main-content">
        <AppHeader user={user} onLogout={signOut} onLogin={() => navigate('/login')} />
        <section className="!my-6 !flex !flex-wrap !items-end !justify-between !gap-3">
          <div><p className="!mb-1 !text-[11px] !font-semibold !tracking-[.12em] !text-[#90D5FF]">MONEY MANAGEMENT</p><h1 className="!m-0 !text-[clamp(22px,3vw,28px)] !font-semibold !tracking-[-.04em] !text-[#D8DEE9]">Loans &amp; Repayments</h1><p className="!mt-1.5 !text-[13px] !text-[#A0A9B8]">Keep track of money you lend and borrow, including partial repayments.</p></div>
          <Link to="/" className="!text-xs !font-medium !text-[#90D5FF] !no-underline hover:!underline">← Back to dashboard</Link>
        </section>

        <section className="!mb-5 !grid !grid-cols-1 !gap-2 sm:!grid-cols-3">
          <SummaryCard label="Still to receive" amount={totals.toReceive} icon={ArrowDownLeft} tone="text-[#7DD6A5]" />
          <SummaryCard label="Still to return" amount={totals.toReturn} icon={ArrowUpRight} tone="text-[#F0B979]" />
          <SummaryCard label="Net loan position" amount={totals.toReceive - totals.toReturn} icon={Wallet} tone="text-[#90D5FF]" />
        </section>

        <section className="!mb-5 !grid !grid-cols-1 !gap-3 lg:!grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="!min-w-0 !border !border-[#414957] !bg-[#292E38] !p-4 sm:!p-5">
            <div className="!mb-4 !flex !items-center !gap-2"><span className="!grid !h-8 !w-8 !place-items-center !bg-[#323845] !text-[#90D5FF]"><Plus size={17}/></span><div><h2 className="!m-0 !text-sm !font-semibold !text-[#D8DEE9]">Add a record</h2><p className="!m-0 !mt-0.5 !text-[11px] !text-[#A0A9B8]">Record money lent or borrowed</p></div></div>
            <div className="!mb-4 !grid !grid-cols-2 !gap-1 !bg-[#22262E] !p-1"><button type="button" onClick={() => setDirection('lent')} className={`!rounded-md !py-2 !text-xs !font-semibold ${direction === 'lent' ? '!bg-[#39434C] !text-[#D8DEE9]' : '!text-[#A0A9B8]'}`}>I lent money</button><button type="button" onClick={() => setDirection('borrowed')} className={`!rounded-md !py-2 !text-xs !font-semibold ${direction === 'borrowed' ? '!bg-[#39434C] !text-[#D8DEE9]' : '!text-[#A0A9B8]'}`}>I borrowed money</button></div>
            <form onSubmit={submitLoan} className="!grid !grid-cols-2 !gap-3">
              <label className="!col-span-2"><span className={labelClass}>{direction === 'lent' ? 'Person you gave money to' : 'Person you borrowed from'}</span><input className={inputClass} value={form.person} onChange={(e) => setForm({ ...form, person: e.target.value })} placeholder="Name" maxLength={100} required /></label>
              <label className="!col-span-2"><span className={labelClass}>Amount (BDT)</span><input className={inputClass} type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" required /></label>
              <label><span className={labelClass}>Date</span><input className={inputClass} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></label>
              <label><span className={labelClass}>Due date (optional)</span><input className={inputClass} type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></label>
              <label className="!col-span-2"><span className={labelClass}>Note (optional)</span><input className={inputClass} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} maxLength={300} placeholder="Add a short note" /></label>
              <button disabled={saving} className="primary-button compact !col-span-2 !mt-1 !justify-center disabled:!cursor-not-allowed disabled:!opacity-60">{saving ? 'Saving…' : 'Save record'}</button>
            </form>
          </div>

          <div className="!min-w-0 !border !border-[#414957] !bg-[#292E38] !p-4 sm:!p-5">
            <div className="!mb-4 !flex !items-center !justify-between !gap-3"><div><h2 className="!m-0 !text-sm !font-semibold !text-[#D8DEE9]">Your records</h2><p className="!m-0 !mt-1 !text-[11px] !text-[#A0A9B8]">Open balances and payment history</p></div><span className="!text-xs !text-[#A0A9B8]">{loans.length} total</span></div>
            <div className="!mb-3 !flex !flex-wrap !gap-1">{[['all','All'],['lent','Lent'],['borrowed','Borrowed']].map(([value,label]) => <button key={value} onClick={() => setFilter(value)} className={`!rounded-md !border !px-3 !py-1.5 !text-[11px] !font-medium ${filter === value ? '!border-[#536273] !bg-[#39434C] !text-[#D8DEE9]' : '!border-[#414957] !bg-transparent !text-[#A0A9B8]'}`}>{label}</button>)}</div>
            {isLoading ? <p className="!py-8 !text-center !text-xs !text-[#A0A9B8]">Loading records…</p> : visible.length === 0 ? <div className="!flex !min-h-52 !flex-col !items-center !justify-center !text-center"><span className="!mb-3 !grid !h-11 !w-11 !place-items-center !bg-[#323845] !text-[#90D5FF]"><HandCoins size={21}/></span><strong className="!text-sm !font-semibold !text-[#D8DEE9]">No loan records yet</strong><p className="!mt-1 !max-w-[270px] !text-xs !leading-5 !text-[#A0A9B8]">When you lend or borrow money, add it here to keep the remaining balance clear.</p></div> : <div className="!flex !max-h-[610px] !flex-col !gap-2 !overflow-y-auto !pr-1">
              {visible.map((loan) => <article key={loan._id} className="!border !border-[#3D4653] !bg-[#252A33] !p-3">
                <div className="!flex !items-start !justify-between !gap-3"><div className="!flex !min-w-0 !items-start !gap-2.5"><span className="!mt-0.5 !grid !h-8 !w-8 !shrink-0 !place-items-center !bg-[#323845] !text-[#90D5FF]">{loan.direction === 'lent' ? <ArrowUpRight size={17}/> : <ArrowDownLeft size={17}/>}</span><div className="!min-w-0"><strong className="!block !truncate !text-[13px] !font-semibold !text-[#D8DEE9]">{loan.person}</strong><span className="!mt-0.5 !block !text-[10px] !text-[#A0A9B8]">{loan.direction === 'lent' ? 'You lent' : 'You borrowed'} · {new Date(loan.date).toLocaleDateString('en-GB')}</span></div></div><div className="!text-right"><strong className="!block !whitespace-nowrap !text-[13px] !tabular-nums !text-[#D8DEE9]">BDT {formatAmount(loan.outstanding)}</strong><span className={`!text-[10px] ${loan.status === 'settled' ? '!text-[#7DD6A5]' : '!text-[#F0B979]'}`}>{loan.status === 'settled' ? 'Settled' : 'Outstanding'}</span></div></div>
                <div className="!mt-3 !flex !flex-wrap !items-center !justify-between !gap-2 !border-t !border-[#3D4653] !pt-2.5"><span className="!text-[10px] !text-[#A0A9B8]">Original: BDT {formatAmount(loan.amount)} · Paid: BDT {formatAmount(loan.paid)}</span><div className="!flex !items-center !gap-2">{loan.status !== 'settled' && <button onClick={() => { setRepaying(repaying === loan._id ? null : loan._id); setRepaymentAmount(''); }} className="!inline-flex !items-center !gap-1 !text-[11px] !font-semibold !text-[#90D5FF]"> <RotateCcw size={13}/> Record payment</button>}<button onClick={() => removeLoan(loan)} aria-label="Delete loan" className="!grid !h-7 !w-7 !place-items-center !text-[#A0A9B8] hover:!text-[#F08A8A]"><Trash2 size={14}/></button></div></div>
                {loan.repayments?.length > 0 && <div className="!mt-2 !space-y-1 !border-t !border-[#3D4653] !pt-2"><p className="!m-0 !text-[10px] !font-semibold !text-[#A0A9B8]">PAYMENT HISTORY</p>{loan.repayments.map((payment) => <div key={payment._id} className="!flex !justify-between !gap-2 !text-[11px] !text-[#A0A9B8]"><span>{new Date(payment.date).toLocaleDateString('en-GB')}</span><span className="!tabular-nums">BDT {formatAmount(payment.amount)}</span></div>)}</div>}
                {repaying === loan._id && <form onSubmit={(event) => submitRepayment(event, loan)} className="!mt-3 !grid !grid-cols-[1fr_1fr_auto] !items-end !gap-2 !border-t !border-[#3D4653] !pt-3 max-[460px]:!grid-cols-2"><label><span className={labelClass}>Amount (BDT)</span><input className={inputClass} type="number" min="0.01" max={loan.outstanding} step="0.01" value={repaymentAmount} onChange={(e) => setRepaymentAmount(e.target.value)} required /></label><label><span className={labelClass}>Date</span><input className={inputClass} type="date" value={repaymentDate} onChange={(e) => setRepaymentDate(e.target.value)} required /></label><button className="primary-button compact !h-[38px] !px-3 max-[460px]:!col-span-2">Save</button></form>}
              </article>)}
            </div>}
          </div>
        </section>
        <p className="!mb-5 !text-[11px] !leading-5 !text-[#778293]">Loan transfers and repayments affect your available cash balance, but are kept separate from regular income and expense reports.</p>
        <AppFooter />
      </main>
    </div>
  );
}

function SummaryCard({ label, amount, icon: Icon, tone }) {
  return <div className="!flex !min-w-0 !items-center !justify-between !gap-3 !border !border-[#414957] !bg-[#292E38] !p-4"><div><p className="!m-0 !text-[11px] !font-medium !text-[#A0A9B8]">{label}</p><strong className="!mt-2 !block !text-[clamp(17px,2vw,22px)] !font-semibold !tabular-nums !text-[#D8DEE9]">BDT {formatAmount(amount)}</strong></div><span className={`!grid !h-9 !w-9 !shrink-0 !place-items-center !bg-[#323845] ${tone}`}><Icon size={18}/></span></div>;
}
