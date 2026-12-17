import { formatAmount } from '../utils/money.js';

export default function MoneyAmount({ value, className = '' }) {
  const formatted = formatAmount(value);
  return (
    <span className={`money-amount currency-value ${className}`}>
      <span className="money-currency-code" aria-label="Bangladeshi taka">BDT</span>
      {formatted}
    </span>
  );
}
