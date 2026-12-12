import { useMemo, useState } from 'react';
import { CalendarRange, ChartNoAxesCombined, FileImage, FileText, Printer, X } from 'lucide-react';
import { useMonthlyReportQuery, useYearlyReportQuery } from '../services/api.js';
import MoneyAmount from './MoneyAmount.jsx';

const monthName = (month) => new Date(2000, month - 1, 1).toLocaleDateString('en', { month: 'long' });
const plainAmount = (value) => Number(value || 0).toLocaleString('en-BD', { maximumFractionDigits: 0 });
const formatDate = (value) => new Date(value).toLocaleDateString('en-BD', { day: '2-digit', month: 'short', year: 'numeric' });
const transactionLabel = (item) => item.sourceNote?.title || item.description || item.category || 'Transaction';

export default function SummaryCenter({ transactions = [] }) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const [mode, setMode] = useState('monthly');
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [preview, setPreview] = useState(false);
  const { data: yearData } = useYearlyReportQuery(year);
  const { data: monthData } = useMonthlyReportQuery({ year, month });
  const yearly = yearData?.report || {};
  const monthly = monthData?.report || {};
  const years = useMemo(() => {
    const found = transactions.map((item) => new Date(item.date).getFullYear()).filter((value) => Number.isFinite(value));
    const first = found.length ? Math.min(...found) : currentYear;
    return Array.from({ length: Math.max(1, currentYear - first + 1) }, (_, index) => currentYear - index);
  }, [transactions, currentYear]);
  const selected = mode === 'monthly' ? monthly : yearly;
  const title = mode === 'monthly' ? `${monthName(month)} ${year}` : `${year} Annual Summary`;
  const income = Number(selected.income || 0);
  const expense = Number(selected.expense || 0);
  const balance = Number(selected.balance ?? income - expense);
  const monthlyTransactions = useMemo(() => [...(monthly.transactions || [])].sort((a, b) => {
    const createdA = new Date(a.createdAt || a.date || 0).getTime();
    const createdB = new Date(b.createdAt || b.date || 0).getTime();
    if (createdB !== createdA) return createdB - createdA;
    return String(b._id || '').localeCompare(String(a._id || ''));
  }), [monthly.transactions]);

  function downloadImage() {
    const ledgerRows = mode === 'monthly' ? monthlyTransactions : [];
    const canvas = document.createElement('canvas');
    canvas.width = 1240;
    canvas.height = Math.max(1754, 1450 + ledgerRows.length * 46);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#22262E'; ctx.font = 'bold 52px Arial'; ctx.fillText('MoneyFlow', 90, 130);
    ctx.fillStyle = '#667085'; ctx.font = '24px Arial'; ctx.fillText('FINANCIAL SUMMARY', 90, 190);
    ctx.fillStyle = '#22262E'; ctx.font = 'bold 42px Arial'; ctx.fillText(title, 90, 280);
    const rows = [['Total income', income], ['Total expenses', expense], ['Net balance', balance]];
    rows.forEach(([label, value], index) => {
      const y = 410 + index * 150;
      ctx.fillStyle = '#f1f3f5'; ctx.fillRect(80, y - 58, 1080, 112);
      ctx.fillStyle = '#667085'; ctx.font = '26px Arial'; ctx.fillText(label, 115, y);
      ctx.fillStyle = '#22262E'; ctx.font = 'bold 32px Arial'; ctx.textAlign = 'right';
      ctx.fillText(`BDT ${Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })}`, 1115, y); ctx.textAlign = 'left';
    });
    let calculationY = 1010;
    if (ledgerRows.length) {
      ctx.fillStyle = '#22262E'; ctx.font = 'bold 26px Arial'; ctx.fillText('Income & expense details', 90, 1010);
      const tableTop = 1060;
      ctx.fillStyle = '#eef1f4'; ctx.fillRect(80, tableTop, 1080, 46);
      ctx.fillStyle = '#344054'; ctx.font = 'bold 19px Arial';
      ctx.fillText('No.', 100, tableTop + 30); ctx.fillText('Date', 155, tableTop + 30); ctx.fillText('Type', 380, tableTop + 30); ctx.fillText('Details', 550, tableTop + 30);
      ctx.textAlign = 'right'; ctx.fillText('Amount (BDT)', 1135, tableTop + 30); ctx.textAlign = 'left';
      ledgerRows.forEach((item, index) => {
        const y = tableTop + 46 + index * 46;
        ctx.strokeStyle = '#d7dde5'; ctx.beginPath(); ctx.moveTo(80, y + 1); ctx.lineTo(1160, y + 1); ctx.stroke();
        ctx.fillStyle = '#344054'; ctx.font = '18px Arial';
        ctx.fillText(String(index + 1), 100, y + 29);
        ctx.fillText(formatDate(item.date), 155, y + 29);
        ctx.fillText(item.type === 'income' ? 'Income' : 'Expense', 380, y + 29);
        ctx.fillText(transactionLabel(item).slice(0, 34), 550, y + 29);
        ctx.textAlign = 'right'; ctx.fillText(`BDT ${plainAmount(item.amount)}`, 1135, y + 29); ctx.textAlign = 'left';
      });
      calculationY = tableTop + 46 + ledgerRows.length * 46 + 70;
    }
    ctx.fillStyle = '#22262E'; ctx.font = 'bold 24px Arial';
    ctx.fillText(`Summation: Income - Expenses = BDT ${plainAmount(balance)}`, 90, calculationY);
    ctx.fillStyle = '#667085'; ctx.font = '20px Arial'; ctx.textAlign = 'left'; ctx.fillText(`Generated by MoneyFlow · ${new Date().toLocaleDateString('en-BD')}`, 90, canvas.height - 70); ctx.textAlign = 'right'; ctx.fillText('Develop by: Abdur Rab', 1150, canvas.height - 70); ctx.textAlign = 'left';
    const anchor = document.createElement('a'); anchor.download = `MoneyFlow-${mode}-${year}${mode === 'monthly' ? `-${String(month).padStart(2, '0')}` : ''}.png`; anchor.href = canvas.toDataURL('image/png'); anchor.click();
  }

  return <section className="panel insight-panel summary-center" id="summaries">
    <div className="section-heading"><div><h3>Financial summaries</h3><p className="muted">Review monthly and yearly income, expenses and net balance.</p></div><ChartNoAxesCombined size={21}/></div>
    <div className="summary-tabs"><button className={mode === 'monthly' ? 'active' : ''} onClick={() => setMode('monthly')}><CalendarRange size={15}/> Monthly</button><button className={mode === 'yearly' ? 'active' : ''} onClick={() => setMode('yearly')}><ChartNoAxesCombined size={15}/> Yearly</button></div>
    {mode === 'monthly' ? <div className="summary-periods"><div className="summary-period-group"><span className="summary-overline">RUNNING MONTH</span><button className={`summary-period current ${year === currentYear && month === now.getMonth() + 1 ? 'selected' : ''}`} onClick={() => { setYear(currentYear); setMonth(now.getMonth() + 1); }}><strong>{monthName(now.getMonth() + 1)} {currentYear}</strong><span>Current month summary</span></button></div><div className="summary-period-group"><span className="summary-overline">OTHER MONTHS</span><div className="summary-select-row"><label>Year<select value={year} onChange={(event) => setYear(Number(event.target.value))}>{years.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><label>Month<select value={month} onChange={(event) => setMonth(Number(event.target.value))}>{Array.from({ length: 12 }, (_, index) => index + 1).map((value) => <option key={value} value={value}>{monthName(value)}</option>)}</select></label></div></div></div> : <div className="summary-periods"><div className="summary-period-group"><span className="summary-overline">RUNNING YEAR</span><button className={`summary-period current ${year === currentYear ? 'selected' : ''}`} onClick={() => setYear(currentYear)}><strong>{currentYear}</strong><span>Current financial year</span></button></div><div className="summary-period-group"><span className="summary-overline">YEAR HISTORY</span><div className="summary-year-list">{years.map((value) => <button key={value} className={year === value ? 'selected' : ''} onClick={() => setYear(value)}>{value}</button>)}</div></div></div>}
    <div className="summary-result"><div className="summary-result-heading"><div><span className="summary-overline">{mode === 'monthly' ? 'MONTHLY RESULT' : 'YEARLY RESULT'}</span><h4>{title}</h4></div><button className="secondary-button" onClick={() => setPreview(true)}>Preview <FileText size={15}/></button></div><div className="summary-totals"><div><span>Income</span><strong className="positive"><MoneyAmount value={income}/></strong></div><div><span>Expenses</span><strong className="negative"><MoneyAmount value={expense}/></strong></div><div><span>Net balance</span><strong><MoneyAmount value={balance}/></strong></div></div>
      {mode === 'monthly' && <div className="monthly-transactions"><div className="monthly-transactions-heading"><span className="summary-overline">INCOME & EXPENSE DETAILS</span><span>{monthlyTransactions.length} transactions</span></div>{monthlyTransactions.length ? <div className="monthly-table-wrap"><table className="monthly-transactions-table"><thead><tr><th>No.</th><th>Date</th><th>Type</th><th>Details</th><th className="amount-cell">Amount (BDT)</th></tr></thead><tbody>{monthlyTransactions.map((item, index) => <tr key={item._id}><td>{index + 1}</td><td>{formatDate(item.date)}</td><td><span className={`monthly-type ${item.type}`}>{item.type === 'income' ? 'Income' : 'Expense'}</span></td><td>{transactionLabel(item)}</td><td className="amount-cell">{plainAmount(item.amount)}</td></tr>)}</tbody></table></div> : <p className="monthly-transactions-empty">No income or expense transactions recorded for this month.</p>}</div>}
      {mode === 'yearly' && <div className="summary-month-breakdown"><span className="summary-overline">MONTH-BY-MONTH</span>{Array.from({ length: 12 }, (_, index) => index + 1).map((value) => { const item = yearly.monthly?.[value] || { income: 0, expense: 0 }; return <button key={value} onClick={() => { setMonth(value); setMode('monthly'); }}><span>{monthName(value)}</span><strong><MoneyAmount value={item.income - item.expense}/></strong><small>Income <MoneyAmount value={item.income}/> · Expense <MoneyAmount value={item.expense}/></small></button>; })}</div>}
      <div className="summary-calculation"><span>Summation</span><strong>Income − Expenses = BDT {plainAmount(balance)}</strong></div>
    </div>
    {preview && <div className="summary-preview-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(false); }}><div className="summary-preview-dialog" role="dialog" aria-modal="true" aria-label="A4 financial summary preview"><div className="summary-preview-toolbar"><strong>Preview</strong><div><button className="secondary-button" onClick={downloadImage}><FileImage size={15}/> Export image</button><button className="secondary-button" onClick={() => window.print()}><Printer size={15}/> Export PDF</button><button className="icon-button" onClick={() => setPreview(false)} aria-label="Close preview"><X size={18}/></button></div></div><article className="a4-summary" id="a4-summary"><div className="a4-brand">MoneyFlow <span>PERSONAL FINANCE</span></div><div className="a4-rule"/><p className="summary-overline">FINANCIAL SUMMARY</p><h1>{title}</h1><p className="a4-subtitle">A clear overview of your income, expenses and net position.</p><div className="a4-total-grid"><div><span>Total income</span><strong>BDT {income.toLocaleString('en-BD')}</strong></div><div><span>Total expenses</span><strong>BDT {expense.toLocaleString('en-BD')}</strong></div><div><span>Net balance</span><strong>BDT {balance.toLocaleString('en-BD')}</strong></div></div>{mode === 'monthly' && <><h2>Income & expense details</h2>{monthlyTransactions.length ? <table className="a4-transactions-table"><thead><tr><th>No.</th><th>Date</th><th>Type</th><th>Details</th><th>Amount (BDT)</th></tr></thead><tbody>{monthlyTransactions.map((item, index) => <tr key={item._id}><td>{index + 1}</td><td>{formatDate(item.date)}</td><td>{item.type === 'income' ? 'Income' : 'Expense'}</td><td>{transactionLabel(item)}</td><td>BDT {plainAmount(item.amount)}</td></tr>)}</tbody></table> : <p>No income or expense transactions recorded for this month.</p>}</>}{mode === 'yearly' && <><h2>Monthly breakdown</h2><table><thead><tr><th>Month</th><th>Income</th><th>Expenses</th><th>Net</th></tr></thead><tbody>{Array.from({ length: 12 }, (_, index) => index + 1).map((value) => { const item = yearly.monthly?.[value] || { income: 0, expense: 0 }; return <tr key={value}><td>{monthName(value)}</td><td>BDT {Number(item.income).toLocaleString('en-BD')}</td><td>BDT {Number(item.expense).toLocaleString('en-BD')}</td><td>BDT {(item.income - item.expense).toLocaleString('en-BD')}</td></tr>; })}</tbody></table></>}<div className="a4-calculation"><span>Summation</span><strong>Income − Expenses = BDT {plainAmount(balance)}</strong></div><footer className="a4-report-footer"><span>Generated by MoneyFlow · {new Date().toLocaleDateString('en-BD')}</span><strong>Develop by: Abdur Rab</strong></footer></article></div></div>}
  </section>;
}
