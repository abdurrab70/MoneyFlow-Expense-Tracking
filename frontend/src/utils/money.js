const amountFormatter = new Intl.NumberFormat('en-BD', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatAmount = (value = 0) =>
  amountFormatter.format(Number(value) || 0);

// Keep currency and amount formatting consistent across the application.
export const money = (value = 0) => `BDT ${formatAmount(value)}`;
