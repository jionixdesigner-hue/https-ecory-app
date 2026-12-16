/**
 * Native date pickers show the browser's format (often mm/dd/yyyy), which reads
 * ambiguously in Bangladesh. This repeats the picked date in plain Bangla under the field.
 */
export function AdminDateHint({ value }: { value: string | null | undefined }) {
  const text = formatAdminDate(value);
  if (!text) return null;
  return <small className="admin-date-hint" aria-live="polite">{text}</small>;
}

export function formatAdminDate(value: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(value ?? "");
  if (!m) return "";
  const [, y = "", mo = "", d = "", h, mi] = m;
  const at = new Date(Date.UTC(+y, +mo - 1, +d, h ? +h : 0, mi ? +mi : 0));
  const options: Intl.DateTimeFormatOptions = { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" };
  if (h) Object.assign(options, { hour: "numeric", minute: "2-digit", hour12: true });
  return new Intl.DateTimeFormat("bn-BD", options).format(at);
}
