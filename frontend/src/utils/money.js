const numberFormatter = new Intl.NumberFormat('en-BD', {
  maximumFractionDigits: 0,
});

// Keep the currency prefix in one place so callers never render BDT twice.
export const money = (value = 0) => `BDT ${numberFormatter.format(Number(value) || 0)}`;
