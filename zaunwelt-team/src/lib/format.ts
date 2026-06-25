// Deutsche Datums-/Zeitformatierung.
const dt = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" });
const d = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" });
const t = new Intl.DateTimeFormat("de-DE", { timeStyle: "short" });
const weekday = new Intl.DateTimeFormat("de-DE", { weekday: "long" });

export const fmtDateTime = (ms: number) => dt.format(ms);
export const fmtDate = (ms: number) => d.format(ms);
export const fmtTime = (ms: number) => t.format(ms);
export const fmtWeekday = (ms: number) => weekday.format(ms);

export function relTime(ms: number): string {
  const diff = Date.now() - ms;
  const min = Math.round(diff / 60000);
  if (min < 1) return "gerade eben";
  if (min < 60) return `vor ${min} Min.`;
  const h = Math.round(min / 60);
  if (h < 24) return `vor ${h} Std.`;
  return fmtDate(ms);
}

// Wandelt einen <input type="datetime-local"> Wert in ms (lokal) um und zurück.
export function toLocalInput(ms: number): string {
  const dd = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dd.getFullYear()}-${pad(dd.getMonth() + 1)}-${pad(dd.getDate())}T${pad(dd.getHours())}:${pad(dd.getMinutes())}`;
}
export function fromLocalInput(value: string): number {
  return new Date(value).getTime();
}
