import { money } from '../utils/money.js';

export default function MoneyAmount({ value, className = '' }) {
  const formatted = money(value).replace(/^BDT\s*/i, '');
  return (
    <span className={`money-amount ${className}`}>
      <span className="money-currency-code" aria-label="Bangladeshi taka">BDT</span>
      {' '}{formatted}
    </span>
  );
}
