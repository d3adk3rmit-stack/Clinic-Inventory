export function formatQty(qty: number, unit: string): string {
  const clean = unit.trim();
  if (Math.abs(qty) === 1) return `${qty} ${clean}`;
  const lower = clean.toLowerCase();
  if (/(s|x|ch|sh)$/.test(lower)) return `${qty} ${clean}es`;
  return `${qty} ${clean}s`;
}
