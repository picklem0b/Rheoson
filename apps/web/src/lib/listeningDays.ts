const STORAGE_KEY = "rheoson-listening-days";
const LIMIT = 180;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

function dayKey(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

function readDays(): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string" && DAY_KEY.test(value))
      : [];
  } catch {
    return [];
  }
}

/** Every play marks its day, so the streak counts real listening days. */
export function rememberListeningDay(now = Date.now()): void {
  if (typeof window === "undefined") {
    return;
  }

  const today = dayKey(new Date(now));
  const days = readDays();

  if (days.includes(today)) {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([today, ...days].slice(0, LIMIT)));
  } catch {
    // Storage can be unavailable; the streak simply stays where it was.
  }
}

/** Consecutive days ending today, or yesterday if nothing has played yet today. */
export function readListeningStreak(now = Date.now()): number {
  const days = new Set(readDays());
  const cursor = new Date(now);

  if (!days.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;

  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}
