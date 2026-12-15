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
        <AppHeader user={user} onLogout={signOut} headerHidden={headerHidden} onLogin={() => navigate("/login")} />

        <section className="!my-[22px] !flex !min-w-0 !flex-wrap !items-center !justify-between !gap-[18px] !py-[18px] max-[640px]:!my-2 max-[640px]:!flex-col max-[640px]:!items-start max-[640px]:!gap-3 max-[640px]:!py-[15px]">
          <div>
            <h2 className="!m-0 !mb-[5px] !text-[clamp(19px,2vw,23px)] !font-semibold !leading-[1.35] !tracking-[-0.04em] !text-[#D8DEE9]">
              {user
                ? `Good to see you, ${user.name?.split(" ")[0] || "there"}`
                : "A clearer view of your money"}
            </h2>
            <p className="!m-0 !text-[13px] !leading-[1.65] !text-[#A0A9B8]">
              {user
                ? "Keep track of your money"
                : "Track income, expenses and upcoming costs in one simple place."}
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

        <section className="dashboard-activity-grid !mt-4 !grid !grid-cols-1 !gap-4 !border-0 !bg-transparent min-[1101px]:!grid-cols-2">
          <div className="dashboard-activity-panel !min-w-0 !border-0 !outline-none !bg-[#292E38] !p-5 !shadow-none max-[680px]:!p-4" id="transactions">
            <div className="!flex !min-w-0 !items-center !justify-between !gap-3 max-[480px]:!flex-wrap">
              <div className="!min-w-0">
                <h3 className="!m-0 !mb-[5px] !text-base !font-semibold !leading-[1.45] !tracking-[-0.025em] !text-[#D8DEE9]">Recent transactions</h3>
                <p className="!m-0 !text-xs !leading-[1.6] !text-[#A0A9B8]">Your latest money movements</p>
              </div>
              <button
                className="primary-button compact recent-add-button !inline-flex !shrink-0 !items-center !justify-center !gap-1.5 !whitespace-nowrap"
                onClick={() => {
                  if (requireLogin()) { setTransactionPage(1); setShowTransactionForm(true); }
                }}
              >
                <Plus size={15} /> {user ? "Add new" : "Login to add"}
              </button>
            </div>
            <div className="!my-4 !flex !flex-wrap !items-center !gap-2">
              {["all", "income", "expense"].map((filter) => (
                <button
                  key={filter}
                  className={`!rounded-md !border !px-3 !py-2 !text-xs !font-medium !transition-colors ${transactionFilter === filter ? "!border-[#536273] !bg-[#39434C] !text-[#D8DEE9]" : "!border-[#414957] !bg-transparent !text-[#A0A9B8] hover:!border-[#647386] hover:!text-[#D8DEE9]"}`}
                  onClick={() => { setTransactionFilter(filter); setTransactionPage(1); }}
                >
                  {filter === "all"
                    ? "All"
                    : filter[0].toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>
            {txLoading ? (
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
                <span className="!max-w-[330px]">
                  {user
                    ? "Add your first income or expense to get started."
                    : "Sign in to keep your personal income and expenses private."}
                </span>
                <button
                  className="text-button !mt-2 !border-0 !bg-transparent !text-xs !font-semibold !text-[#B9C9CD] hover:!text-[#D8DEE9]"
                  onClick={() => {
                    if (requireLogin()) setShowTransactionForm(true);
                  }}
                >
                  {user ? "Add transaction" : "Login to add"}
                </button>
              </div>
            ) : (
              <div className="!flex !flex-col !border-0 !outline-none !shadow-none" id="transaction-list">
                {paginatedTransactions.map((transaction) => (
                  <div className="!flex !min-h-12 !min-w-0 !items-center !gap-3 !border-b !border-solid !border-[#414957] !py-[13px] last:!border-b-0 max-[680px]:!gap-2" key={transaction._id}>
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
                      className="!shrink-0 !whitespace-nowrap !text-[13px] !font-semibold !text-[#D8DEE9] max-[680px]:!text-[11px]"
                    >
                      {transaction.type === "income" ? "+" : "−"}
                      <MoneyAmount value={transaction.amount} />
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
              <div className="!mt-3 !flex !items-center !justify-end !gap-2 !border-t !border-solid !border-[#414957] !pt-3" aria-label="Transaction pages">
                <button type="button" className="secondary-button !min-h-[34px] !border !border-solid !border-[#4A5361] !bg-[#323845] !px-3 !py-[7px] !text-xs !text-[#D8DEE9] disabled:!cursor-not-allowed disabled:!opacity-40" disabled={transactionPage <= 1} onClick={() => setTransactionPage((page) => Math.max(1, page - 1))}>Prev</button>
                <button type="button" className="secondary-button !min-h-[34px] !border !border-solid !border-[#4A5361] !bg-[#323845] !px-3 !py-[7px] !text-xs !text-[#D8DEE9] disabled:!cursor-not-allowed disabled:!opacity-40" disabled={transactionPage >= transactionPageCount} onClick={() => setTransactionPage((page) => Math.min(transactionPageCount, page + 1))}>Next</button>
              </div>
            )}
          </div>

          <div className="dashboard-activity-panel !min-w-0 !border-0 !outline-none !bg-[#292E38] !p-5 !shadow-none max-[680px]:!p-4" id="checklist">
            <div className="!flex !items-center !justify-between !gap-3">
              <div className="!min-w-0">
                <h3 className="!m-0 !mb-[5px] !text-base !font-semibold !leading-[1.45] !tracking-[-0.025em] !text-[#D8DEE9]">Cost checklist</h3>
                <p className="!m-0 !text-xs !leading-[1.6] !text-[#A0A9B8]">Tick an item to record its expense</p>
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
                <div className="!my-4 !flex !items-center !justify-between !gap-3 !bg-[#323845] !px-3 !py-2.5 !text-xs !text-[#A0A9B8]">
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
              </>
            ) : (
              <div className="!flex !min-h-[170px] !flex-col !items-center !justify-center !gap-2.5 !text-center !text-[13px] !leading-[1.65] !text-[#A0A9B8]">
                <ClipboardList size={23} className="!text-[#90D5FF]" />
                <span>Sign in to create and manage your cost checklist.</span>
                <button
                  className="!border-0 !bg-transparent !px-2 !py-2 !text-xs !font-semibold !text-[#90D5FF] hover:!text-[#D8DEE9]"
                  onClick={() => navigate("/login")}
                >
                  Login to continue
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="dashboard-insights-grid">
        <section className="!mt-4 !min-w-0 !bg-[#292E38] !p-5 max-[680px]:!p-4">
          <div className="!flex !items-center !justify-between !gap-3 max-[480px]:!flex-wrap">
            <div>
              <h3 className="!m-0 !mb-[5px] !text-base !font-semibold !leading-[1.45] !tracking-[-0.025em] !text-[#D8DEE9]">Monthly snapshot</h3>
              <p className="!m-0 !text-xs !leading-[1.6] !text-[#A0A9B8]">A quick look at this month's activity</p>
            </div>
            <span className="!inline-flex !items-center !border !border-solid !border-[#414957] !px-3 !py-2 !text-xs !text-[#A0A9B8]">
              {new Date().toLocaleDateString("en", {
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>
          <div className="!my-5 !grid !grid-cols-3 !gap-4 max-[480px]:!grid-cols-1">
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
          <div className="monthly-spending-pace !mt-4 !flex !min-w-0 !flex-col !gap-3 !border-0 !pt-4">
            <div className="!flex !items-center !gap-2">
              <span className="!h-2 !w-2 !rounded-full !bg-[#90D5FF]" />
              <strong className="!text-sm !font-semibold !text-[#D8DEE9]">Monthly spending pace</strong>
            </div>
            <div className="!grid !grid-cols-2 !gap-4 max-[480px]:!grid-cols-1">
              <div className="!flex !flex-col !gap-1">
                <span className="!text-xs !text-[#A0A9B8]">Average net balance per day</span>
                <strong className="!text-sm !font-semibold !text-[#D8DEE9]"><MoneyAmount value={averageDailyNet} /></strong>
              </div>
              <div className="!flex !flex-col !gap-1">
                <span className="!text-xs !text-[#A0A9B8]">Average expenses per day</span>
                <strong className="!text-sm !font-semibold !text-[#D8DEE9]"><MoneyAmount value={averageDailySpend} /></strong>
              </div>
            </div>
            <p className="!m-0 !text-xs !text-[#A0A9B8]">Based on {daysElapsed} {daysElapsed === 1 ? "day" : "days"} so far.</p>
          </div>
          <div className="!mt-[18px] !min-w-0 !border !border-solid !border-[var(--mf-border)] !bg-[var(--mf-canvas)] !p-4">
            <div className="!flex !flex-wrap !items-start !justify-between !gap-3 max-[768px]:!flex-col max-[768px]:!items-stretch">
              <div className="!min-w-0">
                <strong className="!mb-1 !block !text-[13px] !font-semibold !text-[var(--mf-ink)]">Daily expenses</strong>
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
