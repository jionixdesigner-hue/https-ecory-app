import { useState } from "react";
import { CalendarDays, Clock3, ChevronLeft, ChevronRight } from "lucide-react";
import { doctorSchedule, dhakaToday, shiftBookingDay } from "@/lib/doctor-schedule";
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
  const s = doctorSchedule(config),
    today = dhakaToday();
  const [start, setStart] = useState(date || today);
  const locale = bn ? "bn-BD" : "en-GB";
  const dates = Array.from({ length: 7 }, (_, n) => shiftBookingDay(start, n));
  const times = Array.from(
    { length: 48 },
    (_, n) => `${String(Math.floor(n / 2)).padStart(2, "0")}:${n % 2 ? "30" : "00"}`,
  );
  const pastTime = (t: string) =>
    s.date_enabled && !!date && new Date(`${date}T${t}:00+06:00`).getTime() <= Date.now();
  const selectDate = (value: string) => {
    onDate(value);
    if (value) {
      setStart(value);
      if (time && new Date(`${value}T${time}:00+06:00`).getTime() <= Date.now()) onTime("");
    }
  };
  if (!s.date_enabled && !s.time_enabled)
    return (
      <p className="doctor-manual-schedule">
        {bn
          ? "শুধু ফর্ম পূরণ করে বুকিং করুন। তারিখ ও সময় আমরা জানাব।"
          : "Complete the form to book. We will confirm the date and time."}
      </p>
    );
  return (
    <section className="doctor-schedule-picker doctor-reference-picker">
      {s.date_enabled && (
        <>
          <div className="doctor-picker-heading">
            <h4>
              <CalendarDays size={17} />
              {bn ? "তারিখ নির্বাচন" : "Select date"}
            </h4>
            <div>
              <button
                type="button"
                aria-label={bn ? "আগের তারিখ" : "Previous dates"}
                disabled={disabled || start <= today}
                onClick={() =>
                  setStart(shiftBookingDay(start, -7) < today ? today : shiftBookingDay(start, -7))
                }
              >
                <ChevronLeft size={17} />
              </button>
              <span>
                {new Date(start + "T12:00:00Z").toLocaleDateString(locale, {
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <button
                type="button"
                aria-label={bn ? "পরের তারিখ" : "Next dates"}
                disabled={disabled}
                onClick={() => setStart(shiftBookingDay(start, 7))}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
          <div
            className="doctor-date-options"
            role="group"
            aria-label={bn ? "বুকিংয়ের তারিখ" : "Booking date"}
          >
            {dates.map((d) => (
              <button
                type="button"
                key={d}
                disabled={disabled}
                aria-pressed={date === d}
                onClick={() => selectDate(d)}
              >
                <strong>
                  {new Date(d + "T12:00:00Z").toLocaleDateString(locale, { day: "numeric" })}
                </strong>
                <span>
                  {new Date(d + "T12:00:00Z").toLocaleDateString(locale, { weekday: "short" })}
                </span>
              </button>
            ))}
          </div>
          <label className="doctor-exact-choice">
            {bn ? "অন্য তারিখ বেছে নিন" : "Choose another date"}
            <input
              type="date"
              aria-label={bn ? "বুকিংয়ের তারিখ নির্বাচন" : "Select booking date"}
              min={today}
              required
              disabled={disabled}
              value={date}
              onChange={(e) => selectDate(e.target.value)}
            />
          </label>
        </>
      )}
      {s.time_enabled && (
        <>
          <div className="doctor-picker-heading">
            <h4>
              <Clock3 size={17} />
              {bn ? "সময় নির্বাচন" : "Select time"}
            </h4>
            {time && <strong>{bookingTime(time)}</strong>}
          </div>
          <div
            className="doctor-time-options doctor-time-ruler"
            role="group"
            aria-label={bn ? "বুকিংয়ের সময়" : "Booking time"}
          >
            {times.map((t) => (
              <button
                type="button"
                key={t}
                aria-label={bookingTime(t)}
                aria-pressed={time === t}
                disabled={disabled || pastTime(t)}
                onClick={() => onTime(t)}
              >
                <span aria-hidden />
                <strong>{bookingTime(t)}</strong>
              </button>
            ))}
          </div>
          <label className="doctor-exact-choice">
            {bn ? "নিজের সময় বেছে নিন" : "Choose your time"}
            <input
              type="time"
              aria-label={bn ? "বুকিংয়ের সময় নির্বাচন" : "Select booking time"}
              required
              value={time}
              disabled={disabled}
              onChange={(e) => onTime(e.target.value)}
            />
          </label>
        </>
      )}
      <p className="doctor-slot-note">
        {bn
          ? "আপনার নির্বাচন অনুরোধ হিসেবে জমা হবে। চূড়ান্ত তারিখ ও সময় আমরা নিশ্চিত করব।"
          : "Your selection is a request. We will confirm the final date and time."}
      </p>
    </section>
  );
}
