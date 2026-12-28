/**
 * Precision integer-paise monetary utilities.
 * All financial calculations in MSR Aroma ERP prototype use integer paise (1 INR = 100 paise)
 * to eliminate IEEE-754 floating-point rounding drift.
 */

export function toPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round((rupees + Number.EPSILON) * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function sumPaise(values: number[]): number {
  return values.reduce((acc, v) => acc + Math.round(v), 0);
}

export function subPaise(a: number, b: number): number {
  return Math.round(a) - Math.round(b);
}

/**
 * Compute discount, taxable amount, GST, and final total strictly in integer paise.
 * @param unitRatePaise Selling price per unit in paise
 * @param qty Quantity
 * @param discountBps Discount in basis points (1% = 100 bps, 3% = 300 bps)
 * @param gstBps GST in basis points (5% = 500 bps, 12% = 1200 bps, 18% = 1800 bps)
 */
export function calculateInvoiceLinePaise(
  unitRatePaise: number,
  qty: number,
  discountBps: number,
  gstBps: number
) {
  const grossPaise = Math.round(unitRatePaise * qty);
  const discountPaise = Math.round((grossPaise * discountBps) / 10000);
  const taxablePaise = grossPaise - discountPaise;
  const gstPaise = Math.round((taxablePaise * gstBps) / 10000);
  const totalPaise = taxablePaise + gstPaise;
  const requestedRatePaise =
    qty > 0 ? Math.round(taxablePaise / qty) : unitRatePaise;

  return {
    grossPaise,
    discountPaise,
    taxablePaise,
    gstPaise,
    totalPaise,
    requestedRatePaise,
  };
}

export function formatPaiseINR(paise: number, forceDecimals = false): string {
  const rounded = Math.round(paise);
  const absMod = Math.abs(rounded) % 100;
  const decimals = forceDecimals || absMod !== 0 ? 2 : 0;
  const rupees = rounded / 100;
  return `₹${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(rupees)}`;
}

export function formatPaiseStringINR(paise: string, forceDecimals = false): string {
  if (!/^-?\d+$/.test(paise)) throw new TypeError('Paise amount must be an integer string.');
  const amount = BigInt(paise);
  const negative = amount < 0n;
  const absolute = negative ? -amount : amount;
  const rupees = absolute / 100n;
  const cents = Number(absolute % 100n);
  const decimals = forceDecimals || cents !== 0 ? `.${String(cents).padStart(2, '0')}` : '';
  return `₹${negative ? '-' : ''}${new Intl.NumberFormat('en-IN').format(rupees)}${decimals}`;
}

export function formatPaiseCompact(paise: number): string {
  const absPaise = Math.abs(paise);
  if (absPaise >= 1_000_000_000) {
    return `₹${(paise / 1_000_000_000).toFixed(2)} Cr`;
  }
  if (absPaise >= 10_000_000) {
    return `₹${(paise / 10_000_000).toFixed(2)}L`;
  }
  return formatPaiseINR(paise);
}
