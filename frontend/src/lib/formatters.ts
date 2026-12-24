export function formatINR(amount: number, decimals?: number): string {
  const hasFraction = Math.abs(amount % 1) > 0.001;
  const resolvedDecimals = decimals !== undefined ? decimals : hasFraction ? 2 : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: resolvedDecimals,
    maximumFractionDigits: resolvedDecimals,
  }).format(amount);
  return `₹${formatted}`;
}

export function formatINRSpaced(amount: number, decimals?: number): string {
  const hasFraction = Math.abs(amount % 1) > 0.001;
  const resolvedDecimals = decimals !== undefined ? decimals : hasFraction ? 2 : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: resolvedDecimals,
    maximumFractionDigits: resolvedDecimals,
  }).format(amount);
  return `₹ ${formatted}`;
}

export function formatINRCompact(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 10_000_000) {
    return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  }
  if (abs >= 100_000) {
    return `₹${(amount / 100_000).toFixed(2)}L`;
  }
  return formatINR(amount);
}

export function formatNumberIN(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatDateIN(input: string | Date): string {
  if (!input) return '—';
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [yyyy, mm, dd] = input.split('-');
    return `${dd}/${mm}/${yyyy}`;
  }
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return String(input);
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatStockSummary(kg: number, packets?: number): string {
  const kgText = `${formatNumberIN(kg)} kg`;
  if (packets === undefined) return kgText;
  return `${kgText} · ${formatNumberIN(packets)} pkts`;
}
