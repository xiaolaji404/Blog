import { todayInTimezone } from "./learning-layout.ts";

/** Refresh on a new calendar day, including after a suspended tab resumes. */
export function watchLearningDate(
  timezone: string,
  onChange: (date: string) => void,
  signal: AbortSignal,
) {
  let previousDate = "";
  const refresh = () => {
    if (signal.aborted) return;
    const date = todayInTimezone(timezone);
    if (date === previousDate) return;
    onChange(date);
    previousDate = date;
  };
  if (!signal.aborted) {
    const timer = setInterval(refresh, 60_000);
    signal.addEventListener("abort", () => clearInterval(timer), { once: true });
    refresh();
  }
  return refresh;
}
