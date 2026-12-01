const group = (n) => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// R10,000,000 style, as in the design doc.
export const rands = (n) => (n < 0 ? "−" : "") + "R" + group(n);

// Signed for chips: −R50,000 / +R12,000
export const signed = (n) => (n < 0 ? "−" : n > 0 ? "+" : "") + "R" + group(n);

// Short: R1.2m, R350k
export function short(n) {
  const a = Math.abs(n), sign = n < 0 ? "−" : "";
  if (a >= 1_000_000) return `${sign}R${(a / 1_000_000).toFixed(a % 1_000_000 === 0 ? 0 : 1).replace(/\.0$/, "")}m`;
  if (a >= 1_000) return `${sign}R${Math.round(a / 1_000)}k`;
  return `${sign}R${a}`;
}

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
