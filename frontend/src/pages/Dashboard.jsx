import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
  ClipboardList,
  CalendarDays,
  ChartNoAxesCombined,
  SquarePen,
  ListX,
  ArrowUp,
  HandCoins,
  ArrowDownLeft,
  RotateCcw,
  Activity,
  Gauge,
  ReceiptText,
  Layers,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  useMeQuery,
  useMonthlyReportQuery,
  useLogoutMutation,
  useTransactionsQuery,
  useNotesQuery,
  useSummaryQuery,
  useToggleNoteMutation,
  useDeleteNoteMutation,
  useDeleteTransactionMutation,
  useClearNotesMutation,
  useLoansQuery,
  useAddLoanMutation,
  useAddLoanRepaymentMutation,
  useDeleteLoanMutation,
} from "../services/api.js";
import { clearUser } from "../features/auth/authSlice.js";
import StatCard from "../components/StatCard.jsx";
import MoneyAmount from "../components/MoneyAmount.jsx";
import TransactionForm from "../components/TransactionForm.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import ChecklistQuickAdd from "../components/ChecklistQuickAdd.jsx";
import AppHeader from "../components/AppHeader.jsx";
import AppFooter from "../components/AppFooter.jsx";
import SummaryCenter from "../components/SummaryCenter.jsx";
import { formatAmount } from "../utils/money.js";

export default function Dashboard() {
  const { data: meData } = useMeQuery();
  const user = meData?.user;
  const isAuthenticated = Boolean(user);
  const { data: txData, isLoading: txLoading } = useTransactionsQuery(
    { limit: 200 },
    { skip: !isAuthenticated },
  );
  const { data: noteData } = useNotesQuery(undefined, {
    skip: !isAuthenticated,
  });
  const { data: report } = useSummaryQuery(undefined, {
    skip: !isAuthenticated,
  });
  const { data: loansData, isLoading: loansLoading } = useLoansQuery(undefined, {
    skip: !isAuthenticated,
  });

  const [toggleNote] = useToggleNoteMutation();
  const [deleteNote] = useDeleteNoteMutation();
  const [deleteTransaction] = useDeleteTransactionMutation();
  const [clearNotes] = useClearNotesMutation();
  const [logout] = useLogoutMutation();
  const [addLoan, { isLoading: savingLoan }] = useAddLoanMutation();
  const [addLoanRepayment] = useAddLoanRepaymentMutation();
  const [deleteLoan] = useDeleteLoanMutation();

  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [showLoanOverview, setShowLoanOverview] = useState(false);
  const [loanDirection, setLoanDirection] = useState("lent");
  const [loanFilter, setLoanFilter] = useState("all");
  const [loanForm, setLoanForm] = useState({ person: "", amount: "", date: new Date().toLocaleDateString("en-CA"), dueDate: "", note: "" });
  const [repayingLoan, setRepayingLoan] = useState(null);
  const [loanPaymentAmount, setLoanPaymentAmount] = useState("");
  const [loanPaymentDate, setLoanPaymentDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [transactionFilter, setTransactionFilter] = useState("all");
  const [transactionPage, setTransactionPage] = useState(1);
  const transactionsPerPage = 10;
  const [scrollPercent, setScrollPercent] = useState(0);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const updateScrollProgress = () => {
      const root = document.documentElement;
      const maxScroll = root.scrollHeight - window.innerHeight;
      const next = maxScroll > 0 ? Math.round((window.scrollY / maxScroll) * 100) : 0;
      setScrollPercent(Math.max(0, Math.min(100, next)));
    };
    updateScrollProgress();
    window.addEventListener("scroll", updateScrollProgress, { passive: true });
    window.addEventListener("resize", updateScrollProgress);
    return () => {
      window.removeEventListener("scroll", updateScrollProgress);
      window.removeEventListener("resize", updateScrollProgress);
    };
  }, []);

  function requireLogin() {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/" } });
      return false;
    }
    return true;
  }

  const transactions = useMemo(() => [...(txData?.transactions || [])].sort((a, b) => {
    const createdA = new Date(a.createdAt || a.date || 0).getTime();
    const createdB = new Date(b.createdAt || b.date || 0).getTime();
    if (createdB !== createdA) return createdB - createdA;
    return String(b._id || "").localeCompare(String(a._id || ""));
  }), [txData?.transactions]);
  const notes = noteData?.notes || [];
  const loans = loansData?.loans || [];
  const loanTotals = useMemo(() => loans.reduce((totals, loan) => {
    const amount = Number(loan.amount || 0);
    const paid = Number(loan.paid || 0);
    const outstanding = Number(loan.outstanding || 0);
    if (loan.direction === "lent") {
      totals.lent += amount;
      totals.toReceive += outstanding;
      totals.received += paid;
    } else {
      totals.borrowed += amount;
      totals.toReturn += outstanding;
      totals.returned += paid;
    }
    return totals;
  }, { lent: 0, borrowed: 0, received: 0, returned: 0, toReceive: 0, toReturn: 0 }), [loans]);
  const month = report?.month || { income: 0, expense: 0, balance: 0 };
  const today = new Date();
  const daysElapsed = today.getDate();
  const averageDailyIncome = daysElapsed > 0 ? month.income / daysElapsed : 0;
  const averageDailySpend = daysElapsed > 0 ? month.expense / daysElapsed : 0;
  const averageDailyNet = daysElapsed > 0 ? (month.income - month.expense) / daysElapsed : 0;
  const balance = report?.balance || 0;
  const visibleTransactions = useMemo(
    () =>
      (transactionFilter === "all"
        ? transactions
        : transactions.filter((item) => item.type === transactionFilter)),
    [transactions, transactionFilter],
  );
  const transactionPageCount = Math.ceil(visibleTransactions.length / transactionsPerPage);
  const paginatedTransactions = visibleTransactions.slice(
    (transactionPage - 1) * transactionsPerPage,
    transactionPage * transactionsPerPage,
  );

  useEffect(() => {
    const lastPage = Math.max(1, transactionPageCount);
    if (transactionPage > lastPage) setTransactionPage(lastPage);
  }, [transactionPage, transactionPageCount]);

  const visibleLoans = loans.filter((loan) => loanFilter === "all" || loan.direction === loanFilter);

  async function saveLoanRecord(event) {
    event.preventDefault();
    try {
      await addLoan({ ...loanForm, direction: loanDirection, amount: Number(loanForm.amount), dueDate: loanForm.dueDate || undefined }).unwrap();
      setLoanForm({ person: "", amount: "", date: new Date().toLocaleDateString("en-CA"), dueDate: "", note: "" });
      toast.success(loanDirection === "lent" ? "Lending record added" : "Borrowing record added");
    } catch (error) { toast.error(error.data?.message || "Could not save this record"); }
  }

  async function saveLoanPayment(event, loan) {
    event.preventDefault();
    try {
      await addLoanRepayment({ id: loan._id, amount: Number(loanPaymentAmount), date: loanPaymentDate }).unwrap();
      setRepayingLoan(null); setLoanPaymentAmount(""); toast.success("Repayment recorded");
    } catch (error) { toast.error(error.data?.message || "Could not record repayment"); }
  }

  async function removeLoanRecord(loan) {
    setConfirmAction({ kind: "loan", id: loan._id, direction: loan.direction });
  }

  async function signOut() {
    try {
      await logout().unwrap();
    } catch (error) {
      toast.error(error.data?.message || "Could not complete sign out");
    } finally {
      dispatch(clearUser());
      navigate("/login", { replace: true });
    }
  }

  async function handleNoteCompletion(note) {
    try {
      await toggleNote({
        id: note._id,
        isCompleted: !note.isCompleted,
      }).unwrap();
      toast.success(
        note.isCompleted ? "Checklist item reopened" : "Expense recorded",
      );
    } catch (error) {
      toast.error(error.data?.message || "Could not update checklist item");
    }
  }

  function requestDelete(kind, id, linkedChecklist = false) {
    setConfirmAction({ kind, id, linkedChecklist });
  }

  async function confirmDelete() {
    try {
      if (confirmAction.kind === "note") {
        await deleteNote(confirmAction.id).unwrap();
        toast.success("Checklist item deleted; expense records were kept");
      } else if (confirmAction.kind === "clear-notes") {
        await clearNotes().unwrap();
        toast.success("Checklist cleared; expense records were kept");
      } else if (confirmAction.kind === "loan") {
        await deleteLoan(confirmAction.id).unwrap();
        toast.success("Loan record deleted");
      } else {
        await deleteTransaction(confirmAction.id).unwrap();
        toast.success(confirmAction.linkedChecklist ? "Expense and checklist item deleted" : "Transaction deleted");
      }
    } catch (error) {
      toast.error(error.data?.message || "Could not delete item");
    } finally {
      setConfirmAction(null);
    }
  }

  const completedCount = notes.filter((note) => note.isCompleted).length;

  const chartOptions = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
      return {
        value: `${date.getFullYear()}-${date.getMonth() + 1}`,
        label: date.toLocaleDateString("en", { month: "long", year: "numeric" }),
        year: date.getFullYear(),
        month: date.getMonth() + 1,
      };
    });
  }, []);
  const [chartValue, setChartValue] = useState(chartOptions[0].value);
  const chartPeriod =
    chartOptions.find((option) => option.value === chartValue) || chartOptions[0];
  const { data: chartReport, isFetching: chartFetching } =
    useMonthlyReportQuery(
      { year: chartPeriod.year, month: chartPeriod.month },
      { skip: !isAuthenticated },
    );
  const chartDaysInMonth = new Date(chartPeriod.year, chartPeriod.month, 0).getDate();
  const dailyChartData = Array.from({ length: chartDaysInMonth }, (_, index) => {
    const day = index + 1;
    const row = chartReport?.report?.daily?.[day] || { income: 0, expense: 0 };
    return { day: String(day), expense: Number(row.expense || 0), income: Number(row.income || 0) };
  });
  const chartTotalExpense = dailyChartData.reduce((sum, item) => sum + item.expense, 0);

  const [headerHidden, setHeaderHidden] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const diff = y - lastY;
      if (y <= 8) setHeaderHidden(false);
      else if (diff > 6) setHeaderHidden(true);
      else if (diff < -6) setHeaderHidden(false);
      lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
  const pendingCost = notes
    .filter((note) => !note.isCompleted)
    .reduce((sum, note) => sum + note.cost, 0);
  const rawSpentPercent = month.income ? (month.expense / month.income) * 100 : 0;
  const spentPercent = Math.min(100, rawSpentPercent);
  const formatPercent = (value) => {
    const floored = value >= 100 ? value : Math.floor(value * 100) / 100;
    return String(Number(floored.toFixed(2)));
  };
  const spentMessage = (() => {
    if (!month.income && !month.expense) return "No income recorded this month yet";
    if (!month.income) return "Spending recorded with no income this month";
    if (month.expense === month.income) return "100% of this month's income has been spent";
    if (month.expense > month.income) {
      const over = formatAmount(month.expense - month.income);
      return `${formatPercent(rawSpentPercent)}% of this month's income has been spent, BDT ${over} over`;
    }
    return `${formatPercent(rawSpentPercent)}% of this month's income has been spent`;
  })();

  return (
    <div className="app-shell">
      <main className="main-content" id="overview">
        <AppHeader user={user} onLogout={signOut} headerHidden={headerHidden} onLogin={() => navigate("/login")} />

        <section className="!my-[22px] !flex !min-w-0 !flex-wrap !items-center !justify-between !gap-[18px] !py-[18px] max-[640px]:!my-2 max-[640px]:!flex-col max-[640px]:!items-start max-[640px]:!gap-3 max-[640px]:!py-[15px]">
          <div>
            <h2 className="!m-0 !mb-[5px] !text-[clamp(19px,2vw,23px)] !font-semibold !leading-[1.35] !tracking-[-0.04em] !text-[#D8DEE9]">
              {user
                ? `Good to see you, ${user.name?.split(" ")[0] || "there"}`
                : "Your money, at a glance"}
            </h2>
            <p className="!m-0 !text-[13px] !leading-[1.65] !text-[#A0A9B8]">
              {user
                ? "Here’s where things stand."
                : "Track what comes in, what goes out, and what’s coming up."}
            </p>
          </div>
          <div className="!flex !shrink-0 !flex-wrap !items-center !justify-end !gap-2.5 max-[640px]:!w-full max-[640px]:!justify-start">
            {/* <div className="date-pill">
              <CalendarDays size={16} />{" "}
              {new Date().toLocaleDateString("en-BD", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </div> */}
            {user && (
              <button
                className="primary-button compact add-transaction-date max-[760px]:!hidden"
                onClick={() => {
                  if (requireLogin()) { setTransactionPage(1); setShowTransactionForm(true); }
                }}
              >
                <Plus className="!shrink-0 !text-[#22262E]" size={16} strokeWidth={3} /> Add new
              </button>
            )}
          </div>
        </section>

        <section className="stats-grid">
          <StatCard
            label="Available balance"
            value={<MoneyAmount value={balance} iconSize={17} />}
            icon={Wallet}
            hint="Income minus expenses to date"
          />
          <StatCard
            label="Income this month"
            value={<MoneyAmount value={month.income} iconSize={17} />}
            icon={TrendingUp}
            tone="green"
            hint="Income recorded this month"
          />
          <StatCard
            label="Expenses this month"
            value={<MoneyAmount value={month.expense} iconSize={17} />}
            icon={TrendingDown}
            tone="rose"
            hint="Expenses recorded this month"
          />
          <StatCard
            label="Net this month"
            value={<MoneyAmount value={month.balance} iconSize={17} />}
            icon={ChartNoAxesCombined}
            tone="blue"
            hint="Income after expenses"
          />
        </section>

        <section className="dashboard-activity-grid !mt-1 !grid !grid-cols-1 !gap-1 !border-0 !bg-transparent min-[761px]:!grid-cols-2">
          <div className="dashboard-activity-panel !min-w-0 !border-0 !outline-none !bg-[#292E38] !p-5 !shadow-none max-[680px]:!p-4" id="transactions">
            {showLoanOverview ? (
              <>
                <div className="!mb-4 !flex !items-center !justify-between !gap-3 max-[480px]:!flex-wrap">
                  <div className="!min-w-0">
                    <h3 className="!m-0 !mb-[5px] !text-base !font-semibold !leading-[1.45] !tracking-[-0.025em] !text-[#D8DEE9]">Loans & repayments</h3>
                    <p className="!m-0 !text-xs !leading-[1.6] !text-[#A0A9B8]">Manage lending, borrowing and repayments</p>
                  </div>
                  <button type="button" className="secondary-button !inline-flex !shrink-0 !items-center !justify-center !gap-1.5 !border !border-solid !border-[#414957] !bg-transparent !px-3 !py-2 !text-xs !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]" onClick={() => setShowLoanOverview(false)}>
                    <ArrowDownLeft size={14} /> Transactions
                  </button>
                </div>
          <div className="loan-management-panel !space-y-3">
            {loansLoading ? <p className="!py-8 !text-center !text-xs !text-[#A0A9B8]">Loading loan records…</p> : <>
              <div className="loan-summary-grid !grid !grid-cols-1 min-[440px]:!grid-cols-3 !gap-2">
                {[ ["To receive", loanTotals.toReceive], ["To return", loanTotals.toReturn], ["Net position", loanTotals.toReceive - loanTotals.toReturn] ].map(([label, amount]) => <div key={label} className="loan-summary-card !min-w-0 !border !border-[#414957] !bg-[#252B34] !p-2.5"><span className="!block !text-[10px] !text-[#A0A9B8]">{label}</span><strong className="!mt-1.5 !block !break-words !text-xs !font-semibold !tabular-nums !text-[#B9C9CD]">BDT {formatAmount(amount)}</strong></div>)}
              </div>
              <div className="!grid !grid-cols-1 min-[440px]:!grid-cols-2 !gap-2"><div className="!border !border-[#3D4653] !bg-[#252B34] !p-3"><span className="!block !text-[10px] !text-[#A0A9B8]">Total lent</span><strong className="!mt-1 !block !text-xs !text-[#D8DEE9]">BDT {formatAmount(loanTotals.lent)}</strong><span className="!mt-1 !block !text-[10px] !text-[#A0A9B8]">Received: BDT {formatAmount(loanTotals.received)}</span></div><div className="!border !border-[#3D4653] !bg-[#252B34] !p-3"><span className="!block !text-[10px] !text-[#A0A9B8]">Total borrowed</span><strong className="!mt-1 !block !text-xs !text-[#D8DEE9]">BDT {formatAmount(loanTotals.borrowed)}</strong><span className="!mt-1 !block !text-[10px] !text-[#A0A9B8]">Returned: BDT {formatAmount(loanTotals.returned)}</span></div></div>
              <div className="!grid !grid-cols-1 !gap-3">
                <section className="!min-w-0 !border !border-[#414957] !bg-[#292E38] !p-3 sm:!p-4">
                  <h3 className="!m-0 !text-sm !font-semibold !text-[#D8DEE9]">Add a record</h3>
                  <div className="!my-3 !flex !flex-wrap !items-center !gap-2"><button type="button" onClick={() => setLoanDirection("lent")} className={` !border !px-3 !py-2 !text-xs !font-medium !transition-colors ${loanDirection === "lent" ? "!border-[#536273] !bg-[#39434C] !text-[#D8DEE9]" : "!border-[#414957] !bg-transparent !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]"}`}>I lent money</button><button type="button" onClick={() => setLoanDirection("borrowed")} className={` !border !px-3 !py-2 !text-xs !font-medium !transition-colors ${loanDirection === "borrowed" ? "!border-[#536273] !bg-[#39434C] !text-[#D8DEE9]" : "!border-[#414957] !bg-transparent !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]"}`}>I borrowed money</button></div>
                  <form onSubmit={saveLoanRecord} className="!grid !grid-cols-1 min-[560px]:!grid-cols-6 !gap-3">
                    <label className="!col-span-1 min-[560px]:!col-span-3"><span className="!mb-1 !block !text-[10px] !text-[#A0A9B8]">{loanDirection === "lent" ? "Person you gave money to" : "Person you borrowed from"}</span><input className="!w-full !border !border-[#414957] !bg-[#22262E] !px-3 !py-2 !text-xs !text-[#D8DEE9]" value={loanForm.person} onChange={(e) => setLoanForm({...loanForm,person:e.target.value})} maxLength={100} placeholder="Name" required /></label>
                    <label className="!col-span-1 min-[560px]:!col-span-3"><span className="!mb-1 !block !text-[10px] !text-[#A0A9B8]">Amount (BDT)</span><input className="!w-full !border !border-[#414957] !bg-[#22262E] !px-3 !py-2 !text-xs !text-[#D8DEE9]" type="number" min="0.01" step="0.01" value={loanForm.amount} onChange={(e) => setLoanForm({...loanForm,amount:e.target.value})} placeholder="0.00" required /></label>
                    <label className="!col-span-1 min-[560px]:!col-span-2"><span className="!mb-1 !block !text-[10px] !text-[#A0A9B8]">Date</span><input className="!w-full !min-w-0 !border !border-[#414957] !bg-[#22262E] !px-2 !py-2 !text-xs !text-[#D8DEE9]" type="date" value={loanForm.date} onChange={(e) => setLoanForm({...loanForm,date:e.target.value})} required /></label>
                    <label className="!col-span-1 min-[560px]:!col-span-2"><span className="!mb-1 !block !text-[10px] !text-[#A0A9B8]">Due date</span><input className="!w-full !min-w-0 !border !border-[#414957] !bg-[#22262E] !px-2 !py-2 !text-xs !text-[#D8DEE9]" type="date" value={loanForm.dueDate} onChange={(e) => setLoanForm({...loanForm,dueDate:e.target.value})} /></label>
                    <label className="!col-span-1 min-[560px]:!col-span-2"><span className="!mb-1 !block !text-[10px] !text-[#A0A9B8]">Note (optional)</span><input className="!w-full !border !border-[#414957] !bg-[#22262E] !px-3 !py-2 !text-xs !text-[#D8DEE9]" value={loanForm.note} onChange={(e) => setLoanForm({...loanForm,note:e.target.value})} maxLength={300} placeholder="Add a short note" /></label>
                    <button disabled={savingLoan} className="primary-button compact !col-span-1 min-[560px]:!col-span-6 !mt-1 !justify-center">{savingLoan ? "Saving…" : "Save record"}</button>
                  </form>
                </section>
                <section className="!min-w-0">
                  <div className="!mb-3 !flex !flex-wrap !items-center !justify-between !gap-2"><div><h3 className="!m-0 !text-sm !font-semibold !text-[#D8DEE9]">Your records</h3><p className="!m-0 !mt-1 !text-[10px] !text-[#A0A9B8]">{loans.length} total · payment history included</p></div><div className="!flex !gap-1">{[["all","All"],["lent","Lent"],["borrowed","Borrowed"]].map(([value,label])=><button key={value} onClick={()=>setLoanFilter(value)} className={` !border !px-3 !py-2 !text-xs !font-medium !transition-colors ${loanFilter===value?"!border-[#536273] !bg-[#39434C] !text-[#D8DEE9]":"!border-[#414957] !bg-transparent !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]"}`}>{label}</button>)}</div></div>
                  {visibleLoans.length ? <div className="!max-h-[min(52vh,520px)] !space-y-2 !overflow-y-auto !pr-1">{visibleLoans.map((loan)=><article key={loan._id} className="!border !border-[#3D4653] !bg-[#252A33] !p-3">
                    <div className="!flex !items-start !justify-between !gap-2"><div className="!min-w-0"><strong className="!block !truncate !text-xs !text-[#D8DEE9]">{loan.person}</strong><span className="!mt-1 !block !text-[10px] !text-[#A0A9B8]">{loan.direction === "lent" ? "You lent" : "You borrowed"} · {new Date(loan.date).toLocaleDateString("en-GB")}{loan.dueDate ? ` · Due ${new Date(loan.dueDate).toLocaleDateString("en-GB")}` : ""}</span></div><div className="!shrink-0 !text-right"><strong className="!block !text-xs !tabular-nums !text-[#D8DEE9]">BDT {formatAmount(loan.outstanding)}</strong><span className="!text-[10px] !text-[#A0A9B8]">{loan.status === "settled" ? "Settled" : "Outstanding"}</span></div></div>
                    {loan.note && <p className="!my-2 !text-[10px] !text-[#A0A9B8]">{loan.note}</p>}
                    <div className="!mt-2 !flex !flex-wrap !items-center !justify-between !gap-2 !border-t !border-[#3D4653] !pt-2"><span className="!text-[10px] !text-[#A0A9B8]">Original: BDT {formatAmount(loan.amount)} · Paid: BDT {formatAmount(loan.paid)}</span><div className="!flex !items-center !gap-2">{loan.status !== "settled" && <button onClick={()=>{setRepayingLoan(repayingLoan===loan._id?null:loan._id);setLoanPaymentAmount("");}} className="!inline-flex !items-center !gap-1.5  !border !border-[#414957] !bg-transparent !px-2.5 !py-1.5 !text-[10px] !font-medium !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]"><RotateCcw size={12}/> Record payment</button>}<button onClick={()=>removeLoanRecord(loan)} aria-label="Delete loan" className="!grid !h-7 !w-7 !place-items-center  !border !border-[#414957] !bg-transparent !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]"><Trash2 size={13}/></button></div></div>
                    {loan.repayments?.length>0 && <div className="!mt-2 !space-y-1 !border-t !border-[#3D4653] !pt-2"><p className="!m-0 !text-[9px] !font-semibold !text-[#A0A9B8]">PAYMENT HISTORY</p>{loan.repayments.map((payment)=><div key={payment._id} className="!flex !justify-between !gap-2 !text-[10px] !text-[#A0A9B8]"><span>{new Date(payment.date).toLocaleDateString("en-GB")}</span><span>BDT {formatAmount(payment.amount)}</span></div>)}</div>}
                    {repayingLoan===loan._id && <form onSubmit={(event)=>saveLoanPayment(event,loan)} className="!mt-2 !grid !grid-cols-2 !gap-2 !border-t !border-[#3D4653] !pt-2"><label><span className="!mb-1 !block !text-[10px] !text-[#A0A9B8]">Amount (BDT)</span><input className="!w-full !border !border-[#414957] !bg-[#22262E] !px-2 !py-2 !text-xs !text-[#D8DEE9]" type="number" min="0.01" max={loan.outstanding} step="0.01" value={loanPaymentAmount} onChange={(e)=>setLoanPaymentAmount(e.target.value)} required /></label><label><span className="!mb-1 !block !text-[10px] !text-[#A0A9B8]">Date</span><input className="!w-full !border !border-[#414957] !bg-[#22262E] !px-2 !py-2 !text-xs !text-[#D8DEE9]" type="date" value={loanPaymentDate} onChange={(e)=>setLoanPaymentDate(e.target.value)} required /></label><button className="primary-button compact !col-span-2 !justify-center">Save payment</button></form>}
                  </article>)}</div> : <div className="!bg-[#252B34] !px-4 !py-8 !text-center"><HandCoins size={22} className="!mx-auto !mb-2 !text-[#B9C9CD]"/><strong className="!block !text-xs !text-[#D8DEE9]">No loan records found</strong><span className="!mt-1 !block !text-[10px] !text-[#A0A9B8]">Add your first lending or borrowing record.</span></div>}
                </section>
              </div>
              <p className="!m-0 !border-t !border-[#414957] !pt-3 !text-[10px] !leading-5 !text-[#778293]">Loan transfers and repayments affect your available cash balance, but stay separate from regular income and expense reports.</p>
            </>}
          </div>
              </>
            ) : (
              <>
            <div className="!flex !min-w-0 !items-center !justify-between !gap-3 max-[480px]:!flex-wrap">
              <div className="!min-w-0">
                <h3 className="!m-0 !mb-[5px] !text-base !font-semibold !leading-[1.45] !tracking-[-0.025em] !text-[#D8DEE9]">{showLoanOverview ? "Loans & repayments" : "Recent transactions"}</h3>
                <p className="!m-0 !text-xs !leading-[1.6] !text-[#A0A9B8]">{showLoanOverview ? "Manage lending, borrowing and repayments" : "Latest income and expenses"}</p>
              </div>
              {user && !showLoanOverview && (
                <button
                  className="primary-button compact recent-add-button !inline-flex !shrink-0 !items-center !justify-center !gap-1.5 !whitespace-nowrap"
                  onClick={() => { setTransactionPage(1); setShowTransactionForm(true); }}
                >
                  <Plus className="!shrink-0 !text-[#22262E]" size={15} strokeWidth={3} /> Add new
                </button>
              )}
            </div>
            {!showLoanOverview && <div className="transaction-filter-grid !my-3 !grid !grid-cols-4 !items-center !gap-2">
              {["all", "income", "expense"].map((filter) => (
                <button
                  key={filter}
                  type="button"
                  className={`transaction-filter-button !inline-flex !min-w-0 !w-full !items-center !justify-center !border !px-2 !py-2 !text-xs !font-medium !transition-colors ${transactionFilter === filter ? "!border-[#536273] !bg-[#39434C] !text-[#D8DEE9]" : "!border-[#414957] !bg-transparent !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]"}`}
                  onClick={() => { setTransactionFilter(filter); setTransactionPage(1); }}
                >
                  <span className="!inline-flex !items-center !gap-1.5">
                    {filter === "all" ? <Layers size={14} /> : filter === "income" ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    {filter === "all" ? "All" : filter[0].toUpperCase() + filter.slice(1)}
                  </span>
                </button>
              ))}
              {user && (
                <button
                  type="button"
                  className="transaction-filter-button !inline-flex !min-w-0 !w-full !items-center !justify-center !gap-1.5 !border !border-[#414957] !bg-transparent !px-2 !py-2 !text-xs !font-medium !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]"
                  onClick={() => setShowLoanOverview(true)}
                >
                  <HandCoins size={14} /> Loans
                </button>
              )}
            </div>}
            {!showLoanOverview && (txLoading ? (
              <p className="!my-6 !text-center !text-[13px] !leading-[1.65] !text-[#A0A9B8]">Loading transactions…</p>
            ) : visibleTransactions.length === 0 ? (
              <div className="!flex !flex-col !items-center !gap-2 !px-3 !py-8 !text-center !text-[13px] !leading-[1.65] !text-[#A0A9B8]">
                <div className="!mb-1 !grid !h-11 !w-11 !place-items-center !bg-[#323845] !text-[#B9C9CD]">
                  <Wallet size={21} />
                </div>
                <strong className="!text-sm !font-semibold !text-[#D8DEE9]">
                  {user
                    ? "No transactions yet"
                    : "Your transactions will appear here"}
                </strong>
                {user && (
                  <span className="!max-w-[330px]">
                    Add your first income or expense to get started.
                  </span>
                )}
              </div>
            ) : (
              <div className="!flex !flex-col !border-0 !outline-none !shadow-none" id="transaction-list">
                {paginatedTransactions.map((transaction) => (
                  <div className="!flex !min-h-12 !min-w-0 !items-center !gap-3 !border-0 !border-b !border-solid !border-[#3A414D] !py-[10px] last:!border-b-0 max-[680px]:!gap-2" key={transaction._id}>
                    <div className="!grid !h-8 !w-8 !shrink-0 !place-items-center !bg-[#323845] !text-[#B9C9CD]">
                      {transaction.type === "income" ? (
                        <ArrowDownRight size={18} />
                      ) : (
                        <ArrowUpRight size={18} />
                      )}
                    </div>
                    <div className="!flex !min-w-0 !flex-1 !flex-col !gap-[3px]">
                      <strong className="!overflow-hidden !text-ellipsis !text-[13px] !font-semibold !leading-[1.4] !text-[#D8DEE9]">
                        {transaction.sourceNote
                          ? notes.find(
                              (item) => item._id === transaction.sourceNote,
                            )?.title ||
                            transaction.description?.replace(
                              /^Checklist:\s*/,
                              "",
                            ) ||
                            "Checklist expense"
                          : transaction.category === "Checklist"
                            ? transaction.description?.replace(
                                /^Checklist:\s*/,
                                "",
                              ) || "Checklist expense"
                            : transaction.category}
                      </strong>
                      <span className="!overflow-hidden !text-ellipsis !text-[11px] !leading-[1.5] !text-[#A0A9B8]">
                        {transaction.sourceNote ||
                        transaction.category === "Checklist"
                          ? "Cost checklist"
                          : transaction.description ||
                            transaction.paymentMethod}
                      </span>
                    </div>
                    <strong
                      className="!w-[104px] !shrink-0 !whitespace-nowrap !text-right !text-[13px] !font-semibold !tabular-nums !text-[#D8DEE9] max-[680px]:!w-[88px] max-[680px]:!text-xs"
                    >
                      {transaction.type === "income" ? "+" : "−"}
                      {formatAmount(transaction.amount)}
                    </strong>
                    <>
                      <button
                        className="icon-button subtle !grid !h-7 !w-7 !shrink-0 !place-items-center !rounded-md !border !border-solid !border-[#414957] !bg-transparent !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]"
                        onClick={() => setEditingTransaction(transaction)}
                        title="Edit transaction"
                        aria-label="Edit transaction"
                      >
                        <SquarePen size={15} />
                      </button>
                      <button
                        className="icon-button subtle !grid !h-7 !w-7 !shrink-0 !place-items-center !rounded-md !border !border-solid !border-[#414957] !bg-transparent !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]"
                        onClick={() => requestDelete("transaction", transaction._id, Boolean(transaction.sourceNote))}
                        title={transaction.sourceNote ? "Delete expense and checklist item" : "Delete transaction"}
                        aria-label={transaction.sourceNote ? "Delete expense and checklist item" : "Delete transaction"}
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  </div>
                ))}
              </div>
            )
            )}
            {visibleTransactions.length > transactionsPerPage && (
              <div className="!mt-2 !flex !items-center !justify-end !gap-2 !border-0 !pt-1" aria-label="Transaction pages">
                <button type="button" className="secondary-button !min-h-[34px] !border !border-solid !border-[#4A5361] !bg-[#323845] !px-3 !py-[7px] !text-xs !text-[#D8DEE9] disabled:!cursor-not-allowed disabled:!opacity-40" disabled={transactionPage <= 1} onClick={() => setTransactionPage((page) => Math.max(1, page - 1))}>Prev</button>
                <button type="button" className="secondary-button !min-h-[34px] !border !border-solid !border-[#4A5361] !bg-[#323845] !px-3 !py-[7px] !text-xs !text-[#D8DEE9] disabled:!cursor-not-allowed disabled:!opacity-40" disabled={transactionPage >= transactionPageCount} onClick={() => setTransactionPage((page) => Math.min(transactionPageCount, page + 1))}>Next</button>
              </div>
            )}
          
              </>
            )}
          </div>

          <div className="dashboard-activity-panel !min-w-0 !border-0 !outline-none !bg-[#292E38] !p-5 !shadow-none max-[680px]:!p-4" id="checklist">
            <div className="checklist-heading !flex !items-center !justify-between !gap-3">
              <div className="!min-w-0">
                <h3 className="!m-0 !mb-[5px] !flex !items-center !gap-2 !text-base !font-semibold !leading-[1.45] !tracking-[-0.025em] !text-[#D8DEE9]"><span className="mf-icon-tile mf-icon-teal"><ClipboardList size={15} /></span>Cost checklist</h3>
                <p className="!m-0 !text-xs !leading-[1.6] !text-[#A0A9B8]">Mark an item when you have paid for it</p>
              </div>
              {user && notes.length > 0 && (
                <button
                  className="!inline-flex !shrink-0 !items-center !gap-1.5 !border-0 !bg-transparent !px-2 !py-2 !text-xs !font-semibold !text-[#E69A9A] hover:!text-[#F0B8B8]"
                  onClick={() => setConfirmAction({ kind: "clear-notes" })}
                >
                  <ListX size={15} /> Clear list
                </button>
              )}
            </div>
            {user ? (
              <>
                <div className="checklist-pending-summary !my-2 !flex !items-center !justify-between !gap-3 !bg-[#323845] !px-3 !py-2 !text-xs !text-[#A0A9B8]">
                  <span>{completedCount} completed</span>
                  <strong className="!font-semibold !text-[#D8DEE9]">
                    <MoneyAmount value={pendingCost} /> pending
                  </strong>
                </div>
                <ChecklistQuickAdd
                  notes={notes}
                  onToggle={handleNoteCompletion}
                  onDelete={(note) => requestDelete("note", note._id)}
                />
                {notes.length === 0 && (
                  <div className="checklist-empty-modern" aria-label="Empty cost checklist">
                    <img src="/logo.svg" alt="MoneyFlow" className="checklist-empty-logo" />
                    <strong>Nothing on your checklist yet</strong>
                    <p>Add upcoming bills or planned purchases above. Mark each item as paid when you record the expense.</p>
                  </div>
                )}
              </>
            ) : (
              <div className="!flex !min-h-[170px] !flex-col !items-center !justify-center !gap-2.5 !text-center !text-[13px] !leading-[1.65] !text-[#A0A9B8]">
                <ClipboardList size={23} className="!text-[#90D5FF]" />
                <span>Your cost checklist will appear here.</span>
              </div>
            )}
          </div>
        </section>

        <div className="dashboard-insights-grid">
        <section className="!mt-0 !min-w-0 !bg-[#292E38] !p-5 max-[680px]:!p-4">
          <div className="!flex !items-center !justify-between !gap-3 max-[480px]:!flex-wrap">
            <div>
              <h3 className="!m-0 !mb-[5px] !text-base !font-semibold !leading-[1.45] !tracking-[-0.025em] !text-[#D8DEE9]">Monthly snapshot</h3>
              <p className="!m-0 !text-xs !leading-[1.6] !text-[#A0A9B8]">Your totals for this month</p>
            </div>
            <span className="!inline-flex !items-center !border !border-solid !border-[#414957] !px-3 !py-2 !text-xs !text-[#A0A9B8]">
              {new Date().toLocaleDateString("en", {
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>
          <div className="!my-5 !grid !grid-cols-3 !gap-1 max-[480px]:!grid-cols-1">
            <div className="!flex !min-w-0 !flex-col !gap-2">
              <span className="!text-xs !text-[#A0A9B8]">Income</span>
              <strong className="!text-base !font-semibold !text-[#D8DEE9]">
                <MoneyAmount value={month.income} />
              </strong>
            </div>
            <div className="!flex !min-w-0 !flex-col !gap-2">
              <span className="!text-xs !text-[#A0A9B8]">Expenses</span>
              <strong className="!text-base !font-semibold !text-[#D8DEE9]">
                <MoneyAmount value={month.expense} />
              </strong>
            </div>
            <div className="!flex !min-w-0 !flex-col !gap-2">
              <span className="!text-xs !text-[#A0A9B8]">Net balance</span>
              <strong className="!text-base !font-semibold !text-[#D8DEE9]">
                <MoneyAmount value={month.balance} />
              </strong>
            </div>
          </div>
          <div className="!h-2 !w-full !overflow-hidden !bg-[#323845]">
            <div className="!h-full !bg-[#90D5FF]" style={{ width: `${spentPercent}%` }} />
          </div>
          <p className="!my-3 !text-xs !leading-relaxed !text-[#A0A9B8]">
            {spentMessage}.
          </p>
          <div className="monthly-spending-pace mf-spending-pace" aria-label="Monthly spending pace">
            <div className="mf-pace-heading">
              <span className="mf-icon-tile mf-icon-blue"><Gauge size={16} /></span>
              <div className="!min-w-0">
                <strong className="!block !text-sm !font-semibold !text-[#D8DEE9]">Monthly spending pace</strong>
                <span className="!text-xs !text-[#AEB9C8]">Daily averages this month</span>
              </div>
            </div>
            <div className="mf-pace-metrics">
              <div className="mf-pace-metric mf-pace-income">
                <span className="mf-pace-symbol mf-icon-teal"><TrendingUp size={17} /></span>
                <div className="!min-w-0">
                  <span className="!block !text-xs !text-[#B8C3D1]">Average income per day</span>
                  <strong className="!mt-1 !block !text-base !font-semibold !text-[#E3EAF3]"><MoneyAmount value={averageDailyIncome} /></strong>
                </div>
              </div>
              <div className="mf-pace-metric mf-pace-spend">
                <span className="mf-pace-symbol mf-icon-orange"><ReceiptText size={17} /></span>
                <div className="!min-w-0">
                  <span className="!block !text-xs !text-[#B8C3D1]">Average spending per day</span>
                  <strong className="!mt-1 !block !text-base !font-semibold !text-[#E3EAF3]"><MoneyAmount value={averageDailySpend} /></strong>
                </div>
              </div>
              <div className="mf-pace-metric mf-pace-net">
                <span className="mf-pace-symbol mf-icon-violet"><Activity size={17} /></span>
                <div className="!min-w-0">
                  <span className="!block !text-xs !text-[#B8C3D1]">Average net per day</span>
                  <strong className="!mt-1 !block !text-base !font-semibold !text-[#E3EAF3]"><MoneyAmount value={averageDailyNet} /></strong>
                </div>
              </div>
            </div>
            <p className="mf-pace-note">Calculated over {daysElapsed} {daysElapsed === 1 ? "day" : "days"} elapsed this month</p>
          </div>
          <div className="!mt-1 !min-w-0 !border !border-solid !border-[var(--mf-border)] !bg-[var(--mf-canvas)] !p-4">
            <div className="!flex !flex-wrap !items-start !justify-between !gap-3 max-[768px]:!flex-col max-[768px]:!items-stretch">
              <div className="!min-w-0">
                <strong className="!mb-1 !flex !items-center !gap-2 !text-[13px] !font-semibold !text-[var(--mf-ink)]"><span className="mf-icon-tile mf-icon-cyan"><ChartNoAxesCombined size={15} /></span>Daily expenses</strong>
                <span className="!text-[13px] !leading-relaxed !text-[var(--mf-muted)]">
                  Total <MoneyAmount value={chartTotalExpense} /> in {chartPeriod.label}
                </span>
              </div>
              <label className="!block !max-w-full max-[768px]:!w-full">
                <span className="sr-only">Choose month</span>
                <select
                  className="!min-h-10 !max-w-full !cursor-pointer !border !border-solid !border-[var(--mf-border)] !bg-[var(--mf-surface)] !px-3 !py-[9px] !text-xs !font-semibold !text-[var(--mf-ink)] !outline-none focus:!border-[var(--mf-accent)] focus:!shadow-[0_0_0_3px_color-mix(in_srgb,var(--mf-accent)_22%,transparent)] max-[768px]:!w-full"
                  value={chartPeriod.value}
                  onChange={(event) => setChartValue(event.target.value)}
                >
                  {chartOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className={`!mt-[10px] !h-[240px] !w-full !min-w-0 !text-[var(--mf-accent)] !transition-opacity !duration-200 max-[768px]:!h-[210px]${chartFetching ? " !opacity-50" : ""}`}>
              {chartTotalExpense === 0 && !chartFetching ? (
                <p className="!m-0 !flex !h-full !items-center !justify-center !px-2 !text-center !text-xs !text-[var(--mf-muted)]">No expenses recorded in {chartPeriod.label}.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart key={chartPeriod.value} data={dailyChartData} margin={{ top: 10, right: 6, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--mf-border)" strokeOpacity={0.7} strokeDasharray="3 3" />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--mf-muted)" }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={6} />
                    <YAxis tick={{ fontSize: 10, fill: "var(--mf-muted)" }} tickLine={false} axisLine={false} width={46} tickFormatter={(value) => (value >= 1000 ? `${(value / 1000).toFixed(value % 1000 ? 1 : 0)}k` : String(value))} />
                    <Tooltip
                      cursor={{ fill: "currentColor", fillOpacity: 0.08 }}
                      labelFormatter={(day) => `Day ${day}`}
                      formatter={(value) => [`BDT ${formatAmount(value)}`, "Expenses"]}
                      contentStyle={{ background: "var(--mf-surface)", border: "1px solid var(--mf-border)", borderRadius: 10, fontSize: 12, color: "var(--mf-ink)" }}
                    />
                    <Bar dataKey="expense" fill="currentColor" radius={[4, 4, 0, 0]} maxBarSize={22} animationDuration={600} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </section>
        {user && <SummaryCenter transactions={transactions} />}
        </div>
        <AppFooter />
      </main>

      {showTransactionForm && user && (
        <TransactionForm onClose={() => { setShowTransactionForm(false); setTransactionPage(1); }} />
      )}
      {editingTransaction && user && (
        <TransactionForm
          transaction={editingTransaction}
          onClose={() => setEditingTransaction(null)}
        />
      )}
      {confirmAction && user && (
        <ConfirmDialog
          title={
            confirmAction.kind === "note"
              ? "Delete checklist item?"
              : confirmAction.kind === "clear-notes"
                ? "Clear the entire checklist?"
                : confirmAction.kind === "loan"
                  ? "Delete this loan record?"
                  : confirmAction.linkedChecklist
                    ? "Delete expense and checklist item?"
                    : "Delete transaction?"
          }
          message={
            confirmAction.kind === "note"
              ? "Only this checklist item will be removed. Any expense already recorded will stay in your transactions."
              : confirmAction.kind === "clear-notes"
                ? "All checklist items will be removed. Existing expense records and reports will remain unchanged."
                : confirmAction.kind === "loan"
                  ? "This record and its complete payment history will be permanently deleted. This action cannot be undone."
                  : confirmAction.linkedChecklist
                    ? "The expense and its linked checklist item will both be permanently removed."
                    : "This transaction will be permanently removed from your records."
          }
          confirmLabel={
            confirmAction.kind === "clear-notes" ? "Clear checklist" : "Delete"
          }
          danger
          onClose={() => setConfirmAction(null)}
          onConfirm={confirmDelete}
        />
      )}
      {scrollPercent > 0 && (
        <button
          type="button"
          className="scroll-progress-button"
          style={{ "--scroll-progress": `${scrollPercent}%` }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label={`Scroll progress ${scrollPercent} percent. Return to top`}
          title="Back to top"
        >
          <span>{scrollPercent}%</span>
          <ArrowUp size={15} />
        </button>
      )}
      {confirmLogout && user && (
        <ConfirmDialog
          title="Sign out of MoneyFlow?"
          message="You will need to sign in again to access your financial dashboard."
          confirmLabel="Sign out"
          danger
          onClose={() => setConfirmLogout(false)}
          onConfirm={signOut}
        />
      )}
    </div>
  );
}
