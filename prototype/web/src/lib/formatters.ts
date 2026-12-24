/**
 * Indian locale formatters for MSR Aroma ERP Prototype.
 * All currency values display in INR (en-IN) and dates in DD/MM/YYYY.
 */

export function formatINR(amount: number, decimals = 2): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
  return `₹ ${formatted}`;
}

export function formatINRCompact(amount: number): string {
  if (Math.abs(amount) >= 10_000_000) {
    return `₹ ${(amount / 10_000_000).toFixed(2)} Cr`;
  }
  if (Math.abs(amount) >= 100_000) {
    return `₹ ${(amount / 100_000).toFixed(2)} L`;
  }
  return formatINR(amount, 0);
}

export function formatNumberIN(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Formats ISO date string (YYYY-MM-DD) or Date as DD/MM/YYYY.
 */
export function formatDateIN(input: string | Date): string {
  if (!input) return '—';
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) {
    // Handle YYYY-MM-DD directly if needed
    const parts = typeof input === 'string' ? input.split('-') : [];
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return String(input);
  }
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatDateTimeIN(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return String(input);
  const time = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${formatDateIN(date)}, ${time}`;
}
