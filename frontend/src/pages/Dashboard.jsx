import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Github,
  MessageCircle,
  Linkedin,
  Mail,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
  ClipboardList,
  CalendarDays,
  ChartNoAxesCombined,
  SquarePen,
  ListX,
  ArrowUp,
} from "lucide-react";
import toast from "react-hot-toast";
import { Moon, Sun } from "lucide-react";
import { getTheme, setTheme } from "../theme";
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
} from "../services/api.js";
import { clearUser } from "../features/auth/authSlice.js";
import StatCard from "../components/StatCard.jsx";
import MoneyAmount from "../components/MoneyAmount.jsx";
import TransactionForm from "../components/TransactionForm.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import ChecklistQuickAdd from "../components/ChecklistQuickAdd.jsx";
import UserMenu from "../components/UserMenu.jsx";
import SummaryCenter from "../components/SummaryCenter.jsx";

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

  const [toggleNote] = useToggleNoteMutation();
  const [deleteNote] = useDeleteNoteMutation();
  const [deleteTransaction] = useDeleteTransactionMutation();
  const [clearNotes] = useClearNotesMutation();
  const [logout] = useLogoutMutation();

  const [showTransactionForm, setShowTransactionForm] = useState(false);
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
  const month = report?.month || { income: 0, expense: 0, balance: 0 };
  const today = new Date();
  const daysElapsed = today.getDate();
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

  function requestDelete(kind, id) {
    setConfirmAction({ kind, id });
  }

  async function confirmDelete() {
    try {
      if (confirmAction.kind === "note") {
        await deleteNote(confirmAction.id).unwrap();
        toast.success("Checklist item deleted; expense records were kept");
      } else if (confirmAction.kind === "clear-notes") {
        await clearNotes().unwrap();
        toast.success("Checklist cleared; expense records were kept");
      } else {
        await deleteTransaction(confirmAction.id).unwrap();
        toast.success("Transaction deleted");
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

  const [theme, setThemeState] = useState(getTheme);
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setThemeState(next);
  }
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
      const over = (month.expense - month.income).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return `${formatPercent(rawSpentPercent)}% of this month's income has been spent, BDT ${over} over`;
    }
    return `${formatPercent(rawSpentPercent)}% of this month's income has been spent`;
  })();

  return (
    <div className="app-shell">
      <main className="main-content" id="overview">
        <header className={`topbar app-header${headerHidden ? " is-hidden" : ""}`}>
          <a className="dashboard-brand" href="/" aria-label="MoneyTrack home">
            <span className="dashboard-logo-wrap">
              <img src="/logo.svg" alt="" />
            </span>
            <strong>MoneyTrack</strong>
          </a>
          <nav className="header-links" aria-label="Main navigation">
            {user?.role === "admin" && <Link to="/admin">Admin</Link>}
          </nav>
          <div className="top-actions">
            <button
              className="icon-button theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            {!user && (
              <button
                className="login-text-button"
                onClick={() => navigate("/login")}
              >
                Login
              </button>
            )}
            {user && (
              <UserMenu user={user} onLogout={() => setConfirmLogout(true)} />
            )}
          </div>
        </header>

        <section className="welcome-row">
          <div>
            <h2>
              {user
                ? `Good to see you, ${user.name?.split(" ")[0] || "there"}`
                : "A clearer view of your money"}
            </h2>
            <p className="muted">
              {user
                ? "Keep track of your money"
                : "Track income, expenses and upcoming costs in one simple place."}
            </p>
          </div>
          <div className="welcome-actions">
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
                className="primary-button compact add-transaction-date"
                onClick={() => {
                  if (requireLogin()) { setTransactionPage(1); setShowTransactionForm(true); }
                }}
              >
                <Plus size={16} /> Add new
              </button>
            )}
          </div>
        </section>

        <section className="stats-grid">
          <StatCard
            label="Available balance"
            value={<MoneyAmount value={balance} iconSize={17} />}
            icon={Wallet}
            hint="All-time income minus expenses"
          />
          <StatCard
            label="Income this month"
            value={<MoneyAmount value={month.income} iconSize={17} />}
            icon={TrendingUp}
            tone="green"
            hint="Money received this month"
          />
          <StatCard
            label="Expenses this month"
            value={<MoneyAmount value={month.expense} iconSize={17} />}
            icon={TrendingDown}
            tone="rose"
            hint="Money spent this month"
          />
          <StatCard
            label="Net this month"
            value={<MoneyAmount value={month.balance} iconSize={17} />}
            icon={ChartNoAxesCombined}
            tone="blue"
            hint="Income less expenses"
          />
        </section>

        <section className="content-grid">
          <div className="panel section-panel" id="transactions">
            <div className="section-heading">
              <div>
                <h3>Recent transactions</h3>
                <p className="muted">Your latest money movements</p>
              </div>
              <button
                className="primary-button compact recent-add-button"
                onClick={() => {
                  if (requireLogin()) { setTransactionPage(1); setShowTransactionForm(true); }
                }}
              >
                <Plus size={15} /> {user ? "Add new" : "Login to add"}
              </button>
            </div>
            <div className="filter-row">
              {["all", "income", "expense"].map((filter) => (
                <button
                  key={filter}
                  className={
                    transactionFilter === filter ? "filter active" : "filter"
                  }
                  onClick={() => { setTransactionFilter(filter); setTransactionPage(1); }}
                >
                  {filter === "all"
                    ? "All"
                    : filter[0].toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>
            {txLoading ? (
              <p className="empty-state">Loading transactions…</p>
            ) : visibleTransactions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <Wallet />
                </div>
                <strong>
                  {user
                    ? "No transactions yet"
                    : "Your transactions will appear here"}
                </strong>
                <span>
                  {user
                    ? "Add your first income or expense to get started."
                    : "Sign in to keep your personal income and expenses private."}
                </span>
                <button
                  className="text-button"
                  onClick={() => {
                    if (requireLogin()) setShowTransactionForm(true);
                  }}
                >
                  {user ? "Add transaction" : "Login to add"}
                </button>
              </div>
            ) : (
              <div className="transaction-list">
                {paginatedTransactions.map((transaction) => (
                  <div className="transaction-row" key={transaction._id}>
                    <div className={`transaction-icon ${transaction.type}`}>
                      {transaction.type === "income" ? (
                        <ArrowDownRight size={18} />
                      ) : (
                        <ArrowUpRight size={18} />
                      )}
                    </div>
                    <div className="transaction-info">
                      <strong>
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
                      <span>
                        {transaction.sourceNote ||
                        transaction.category === "Checklist"
                          ? "Cost checklist"
                          : transaction.description ||
                            transaction.paymentMethod}
                      </span>
                    </div>
                    <strong
                      className={
                        transaction.type === "income" ? "positive" : "negative"
                      }
                    >
                      {transaction.type === "income" ? "+" : "−"}
                      <MoneyAmount value={transaction.amount} />
                    </strong>
                    <>
                      <button
                        className="icon-button subtle"
                        onClick={() => setEditingTransaction(transaction)}
                        title="Edit transaction"
                        aria-label="Edit transaction"
                      >
                        <SquarePen size={15} />
                      </button>
                      <button
                        className="icon-button subtle"
                        onClick={() => transaction.sourceNote
                          ? requestDelete("note", transaction.sourceNote)
                          : requestDelete("transaction", transaction._id)}
                        title={transaction.sourceNote ? "Remove checklist item (keep expense)" : "Delete transaction"}
                        aria-label={transaction.sourceNote ? "Remove checklist item and keep expense" : "Delete transaction"}
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  </div>
                ))}
              </div>
            )}
            {visibleTransactions.length > transactionsPerPage && (
              <div className="transaction-pagination" aria-label="Transaction pages">
                <button type="button" className="secondary-button" disabled={transactionPage <= 1} onClick={() => setTransactionPage((page) => Math.max(1, page - 1))}>Prev</button>
                <button type="button" className="secondary-button" disabled={transactionPage >= transactionPageCount} onClick={() => setTransactionPage((page) => Math.min(transactionPageCount, page + 1))}>Next</button>
              </div>
            )}
          </div>

          <div className="panel section-panel" id="checklist">
            <div className="section-heading">
              <div>
                <h3>Cost checklist</h3>
                <p className="muted">Tick an item to record its expense</p>
              </div>
              {user && notes.length > 0 && (
                <button
                  className="text-button danger-text"
                  onClick={() => setConfirmAction({ kind: "clear-notes" })}
                >
                  <ListX size={15} /> Clear list
                </button>
              )}
            </div>
            {user ? (
              <>
                <div className="check-summary">
                  <span>{completedCount} completed</span>
                  <strong>
                    <MoneyAmount value={pendingCost} /> pending
                  </strong>
                </div>
                <ChecklistQuickAdd
                  notes={notes}
                  onToggle={handleNoteCompletion}
                  onDelete={(note) => requestDelete("note", note._id)}
                />
              </>
            ) : (
              <div className="guest-checklist">
                <ClipboardList size={23} />
                <span>Sign in to create and manage your cost checklist.</span>
                <button
                  className="text-button"
                  onClick={() => navigate("/login")}
                >
                  Login to continue
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="dashboard-insights-grid">
        <section className="panel insight-panel">
          <div className="section-heading">
            <div>
              <h3>Monthly snapshot</h3>
              <p className="muted">A quick look at this month's activity</p>
            </div>
            <span className="date-pill">
              {new Date().toLocaleDateString("en", {
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>
          <div className="snapshot-grid">
            <div>
              <span className="muted">Income</span>
              <strong className="positive">
                <MoneyAmount value={month.income} />
              </strong>
            </div>
            <div>
              <span className="muted">Expenses</span>
              <strong className="negative">
                <MoneyAmount value={month.expense} />
              </strong>
            </div>
            <div>
              <span className="muted">Net balance</span>
              <strong>
                <MoneyAmount value={month.balance} />
              </strong>
            </div>
          </div>
          <div className="progress-track">
            <div style={{ width: `${spentPercent}%` }} />
          </div>
          <p className="spending-insight">
            {spentMessage}.
          </p>
          <div className="snapshot-pace">
            <div className="snapshot-pace-heading">
              <span className="pace-indicator" />
              <strong>Monthly spending pace</strong>
            </div>
            <div className="snapshot-pace-metrics">
              <div>
                <span className="muted">Average net balance per day</span>
                <strong><MoneyAmount value={averageDailyNet} /></strong>
              </div>
              <div>
                <span className="muted">Average expenses per day</span>
                <strong><MoneyAmount value={averageDailySpend} /></strong>
              </div>
            </div>
            <p>Based on {daysElapsed} {daysElapsed === 1 ? "day" : "days"} of this month: net balance is income minus expenses, and expenses per day is your total spending divided by those days.</p>
          </div>
          <div className="daily-chart">
            <div className="daily-chart-head">
              <div>
                <strong>Daily expenses</strong>
                <span className="muted">
                  Total <MoneyAmount value={chartTotalExpense} /> in {chartPeriod.label}
                </span>
              </div>
              <label className="daily-chart-select">
                <span className="sr-only">Choose month</span>
                <select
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
            <div className={`daily-chart-body${chartFetching ? " is-loading" : ""}`}>
              {chartTotalExpense === 0 && !chartFetching ? (
                <p className="daily-chart-empty muted">No expenses recorded in {chartPeriod.label}.</p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart key={chartPeriod.value} data={dailyChartData} margin={{ top: 10, right: 6, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.15} strokeDasharray="3 3" />
                    <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={6} />
                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={46} tickFormatter={(value) => (value >= 1000 ? `${(value / 1000).toFixed(value % 1000 ? 1 : 0)}k` : String(value))} />
                    <Tooltip
                      cursor={{ fill: "currentColor", fillOpacity: 0.08 }}
                      labelFormatter={(day) => `Day ${day}`}
                      formatter={(value) => [`BDT ${Number(value).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, "Expenses"]}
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
        <footer className="footer app-footer">
          <div className="footer-copy">
            <div className="footer-brand">
              <span className="footer-logo-wrap">
                <img src="/logo.svg" alt="" />
              </span>
              <strong>MoneyTrack</strong>
            </div>
            <span>
              © 2026–{new Date().getFullYear()} MoneyTrack. All rights reserved.
            </span>
          </div>
          <div className="social-links" aria-label="Social links">
            <a
              href="https://github.com/abdurrab70"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              title="GitHub"
            >
              <Github size={18} />
            </a>
            <a
              href="https://wa.me/abdur_rab2001"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              title="WhatsApp"
            >
              <MessageCircle size={18} />
            </a>
            <a
              href="https://www.discord.com/users/1513803127663366287"
              target="_blank"
              rel="noreferrer"
              aria-label="Discord"
              title="Discord"
            >
              <img
                className="discord-brand-icon"
                src="/discord-logo.svg"
                alt=""
              />
            </a>
            <a
              href="https://www.linkedin.com/in/md-abdur-rab-90b110185"
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <Linkedin size={18} />
            </a>
            <a
              href="https://mail.google.com/mail/?view=cm&fs=1&to=cse.abdur.rab%40gmail.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Gmail"
              title="Gmail"
            >
              <Mail size={18} />
            </a>
          </div>
        </footer>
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
                : "Delete transaction?"
          }
          message={
            confirmAction.kind === "note"
              ? "Only this checklist item will be removed. Any expense already recorded will stay in your transactions."
              : confirmAction.kind === "clear-notes"
                ? "All checklist items will be removed. Existing expense records and reports will remain unchanged."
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
          title="Sign out of MoneyTrack?"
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
