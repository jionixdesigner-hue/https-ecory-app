export type DoctorSchedule = {
  date_enabled: boolean;
  time_enabled: boolean;
  dates: string[];
  times: string[];
};
export function doctorSchedule(value: unknown): DoctorSchedule {
  const s = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return {
    date_enabled: s["date_enabled"] === true,
    time_enabled: s["time_enabled"] === true,
    dates: Array.isArray(s["dates"])
      ? s["dates"].filter((x): x is string => typeof x === "string")
      : [],
    times: Array.isArray(s["times"])
      ? s["times"].filter((x): x is string => typeof x === "string")
      : [],
  };
}
export const dhakaToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function scheduleError(value: unknown): string | null {
  const s = doctorSchedule(value);
  if (s.time_enabled && !s.date_enabled) return "সময় নির্বাচন চালু করলে তারিখও চালু রাখুন";
  if (
    s.date_enabled &&
    (!s.dates.length ||
      s.dates.some(
        (d) =>
          !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
          Number.isNaN(Date.parse(d + "T12:00:00Z")) ||
          new Date(d + "T12:00:00Z").toISOString().slice(0, 10) !== d,
      ))
  )
    return "সঠিক তারিখ দিন: YYYY-MM-DD, প্রতি লাইনে একটি";
  if (
    s.time_enabled &&
    (!s.times.length || s.times.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))
  )
    return "সঠিক সময় দিন: 24-hour HH:mm, প্রতি লাইনে একটি";
  return null;
}
