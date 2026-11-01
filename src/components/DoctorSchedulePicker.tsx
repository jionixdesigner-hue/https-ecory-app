import { CalendarDays, Clock3 } from "lucide-react";
import { doctorSchedule, dhakaToday } from "@/lib/doctor-schedule";
import { bookingTime } from "@/lib/booking-format";
export function DoctorSchedulePicker({
  config,
  bn,
  date,
  time,
  onDate,
  onTime,
  disabled = false,
}: {
  config: unknown;
  bn: boolean;
  date: string;
  time: string;
  onDate: (d: string) => void;
  onTime: (t: string) => void;
  disabled?: boolean;
}) {
  const s = doctorSchedule(config);
  if (!s.date_enabled)
    return (
      <p className="doctor-manual-schedule">
        {bn
          ? "শুধু বুকিং করুন। তারিখ ও সময় আমরা নিশ্চিত করে জানাব।"
          : "Book now. We will confirm your date and time."}
      </p>
    );
  const dates = [...new Set(s.dates)]
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= dhakaToday())
    .sort();
  return (
    <section className="doctor-schedule-picker">
      <h4>
        <CalendarDays size={17} />
        {bn ? "তারিখ নির্বাচন করুন" : "Select date"}
      </h4>
      <div
        className="doctor-date-options"
        role="group"
        aria-label={bn ? "বুকিংয়ের তারিখ" : "Booking date"}
      >
        {dates.map((d) => (
          <button
            disabled={disabled}
            type="button"
            key={d}
            aria-pressed={date === d}
            onClick={() => {
              onDate(d);
              onTime("");
            }}
          >
            <small>
              {new Date(d + "T12:00:00+06:00").toLocaleDateString(bn ? "bn-BD" : "en-GB", {
                month: "short",
              })}
            </small>
            <strong>
              {new Date(d + "T12:00:00+06:00").toLocaleDateString(bn ? "bn-BD" : "en-GB", {
                day: "numeric",
              })}
            </strong>
            <span>
              {new Date(d + "T12:00:00+06:00").toLocaleDateString(bn ? "bn-BD" : "en-GB", {
                weekday: "short",
              })}
            </span>
          </button>
        ))}
      </div>
      {!dates.length && (
        <p role="status">
          {bn
            ? "নির্বাচনের জন্য তারিখ দেওয়া হয়নি। পরে চেষ্টা করুন।"
            : "No dates are currently offered. Please check later."}
        </p>
      )}
      {s.time_enabled ? (
        <>
          <h4>
            <Clock3 size={17} />
            {bn ? "সময় নির্বাচন করুন" : "Select time"}
          </h4>
          <div
            className="doctor-time-options"
            role="group"
            aria-label={bn ? "বুকিংয়ের সময়" : "Booking time"}
          >
            {[...new Set(s.times)]
              .filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))
              .sort()
              .map((t) => (
                <button
                  type="button"
                  disabled={
                    disabled ||
                    !date ||
                    (date === dhakaToday() &&
                      new Date(`${date}T${t}:00+06:00`).getTime() <= Date.now())
                  }
                  key={t}
                  aria-pressed={time === t}
                  onClick={() => onTime(t)}
                >
                  <span aria-hidden />
                  <strong>{bookingTime(t)}</strong>
                </button>
              ))}
          </div>
        </>
      ) : (
        <p>{bn ? "সময় আমরা পরে নিশ্চিত করে জানাব।" : "We will confirm the time after booking."}</p>
      )}
      <p className="doctor-slot-note">
        {bn
          ? "আপনার নির্বাচন অনুরোধ হিসেবে জমা হবে; Admin চূড়ান্ত সময় নিশ্চিত করবেন।"
          : "Your selection is a request. Admin confirms the final appointment."}
      </p>
    </section>
  );
}
