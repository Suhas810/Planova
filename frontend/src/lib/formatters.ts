/**
 * Formats a numeric amount as currency (USD default).
 * Safely handles null, undefined, invalid currency codes, and NaN.
 */
export function formatCurrency(amount: number | string | null | undefined, currency: string | null | undefined = 'USD'): string {
  const numericAmount = typeof amount === 'number' ? amount : Number(amount);
  const safeAmount = isNaN(numericAmount) ? 0 : numericAmount;

  // Clean currency code: uppercase 3-letter ISO code or fallback to 'USD'
  const cleanCurrency = (currency && typeof currency === 'string' && /^[A-Za-z]{3}$/.test(currency.trim()))
    ? currency.trim().toUpperCase()
    : 'USD';

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: cleanCurrency,
      maximumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `$${safeAmount.toLocaleString('en-US')}`;
  }
}

/**
 * Formats a date string (YYYY-MM-DD or ISO) into readable format (e.g. "Oct 24, 2026").
 */
export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'Date not set';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return String(dateString);
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  } catch {
    return String(dateString);
  }
}

/**
 * Calculates remaining days from now until the target date.
 */
export function getDaysRemaining(targetDate: string | null | undefined): number {
  if (!targetDate) return 0;
  const target = new Date(targetDate).getTime();
  if (isNaN(target)) return 0;
  const now = new Date().setHours(0, 0, 0, 0);
  const diffTime = target - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

