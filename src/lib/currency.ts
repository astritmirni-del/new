/** Monedha zyrtare e platformës — Denari maqedonas */
export const CURRENCY_CODE = "MKD";
export const CURRENCY_LABEL = "MKD";

export function formatMKD(amount: number | null | undefined, decimals = 0): string {
  if (amount == null || Number.isNaN(Number(amount))) return "—";
  const n = Number(amount);
  const formatted = n.toLocaleString("mk-MK", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${formatted} ${CURRENCY_LABEL}`;
}

/** Alias për çmime në listime / seed */
export function formatPrice(amount: number): string {
  if (amount === 0) return "Falas";
  return formatMKD(amount);
}
