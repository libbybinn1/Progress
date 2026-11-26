// src/lib/recording/parseDueDateHe.ts — loose Hebrew due-date text → ISO date (YYYY-MM-DD, local).
// DECISION: best effort only. Anything not recognized returns undefined and the task has no dueDate
//   (the card still shows the original text). Supported: DD.MM(.YYYY) / DD/MM, היום / מחר / מחרתיים,
//   "יום ראשון…שבת" (the next such day, strictly after today), "בעוד N ימים", "שבוע הבא" / "בעוד שבוע"
//   (+7), "שבועיים" (+14), "סוף השבוע" (the coming Thursday).

const WEEKDAYS: Record<string, number> = {
  ראשון: 0,
  שני: 1,
  שלישי: 2,
  רביעי: 3,
  חמישי: 4,
  שישי: 5,
  שבת: 6,
};

function toIsoLocal(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

function nextWeekday(base: Date, weekday: number): Date {
  const diff = (weekday - base.getDay() + 7) % 7 || 7;
  return addDays(base, diff);
}

export function parseDueDateHe(text: string | undefined, now: Date = new Date()): string | undefined {
  if (!text) return undefined;
  const t = text.trim();

  const explicit = t.match(/(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?/);
  if (explicit) {
    const day = Number(explicit[1]);
    const month = Number(explicit[2]) - 1;
    let year = explicit[3] ? Number(explicit[3]) : now.getFullYear();
    if (year < 100) year += 2000;
    const d = new Date(year, month, day);
    if (d.getMonth() !== month || d.getDate() !== day) return undefined;
    // No year given and the date already passed → next year.
    if (!explicit[3] && d < addDays(now, 0)) d.setFullYear(d.getFullYear() + 1);
    return toIsoLocal(d);
  }

  if (t.includes('מחרתיים')) return toIsoLocal(addDays(now, 2));
  if (t.includes('מחר')) return toIsoLocal(addDays(now, 1));
  if (t.includes('היום')) return toIsoLocal(addDays(now, 0));

  const weekday = t.match(/יום\s+(ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת)/);
  if (weekday) return toIsoLocal(nextWeekday(now, WEEKDAYS[weekday[1]]));

  const inDays = t.match(/בעוד\s+(\d+)\s+ימים/);
  if (inDays) return toIsoLocal(addDays(now, Number(inDays[1])));
  if (t.includes('שבועיים')) return toIsoLocal(addDays(now, 14));
  if (t.includes('סוף השבוע')) {
    return toIsoLocal(t.includes('הבא') ? addDays(nextWeekday(now, 4), 7) : nextWeekday(now, 4));
  }
  if (t.includes('שבוע הבא') || t.includes('בעוד שבוע')) return toIsoLocal(addDays(now, 7));

  return undefined;
}
