import { bookingDate, bookingTime } from "@/lib/booking-format";
export function RequestedDoctorSchedule({ booking, bn }: { booking: unknown; bn: boolean }) {
  const b = booking as Record<string, unknown>;
  const d = typeof b["requested_date"] === "string" ? b["requested_date"] : null,
    t = typeof b["requested_time"] === "string" ? b["requested_time"] : null;
  if (!d && !t) return null;
  return (
    <div className="doctor-requested-selection">
      <span>{bn ? "গ্রাহকের নির্বাচিত তারিখ/সময় (অনুরোধ)" : "Customer selection (requested)"}</span>
      <p>
        {d ? bookingDate(d, bn) : "—"}
        {t ? " · " + bookingTime(t) : ""}
      </p>
    </div>
  );
}
