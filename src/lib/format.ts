// src/lib/format.ts — Hebrew display formats (CLAUDE.md: DD.MM.YYYY, ₪).

/** ISO string → DD.MM.YYYY */
export function formatDateHe(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()}`;
}

/** 12000 → "‏12,000 ₪" */
export function formatILS(amount: number): string {
  return new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 }).format(
    amount,
  );
}

/** Seconds → mm:ss (recording timer) */
export function formatDuration(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
