import { useState } from "react";
import { doctorSchedule } from "@/lib/doctor-schedule";
export function AdminDoctorSchedule({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const s = doctorSchedule(value);
  const [dates, setDates] = useState(s.dates.join("\n")),
    [times, setTimes] = useState(s.times.join("\n"));
  return (
    <section className="admin-doctor-schedule sm:col-span-2">
      <h3>বুকিংয়ের তারিখ ও সময় নির্বাচন</h3>
      <p>
        দুটি বন্ধ থাকলে গ্রাহক শুধু বুক করবেন; পরে আপনারা তারিখ/সময় নিশ্চিত করবেন। শুধু তারিখও চালু
        রাখতে পারেন।
      </p>
      <div className="flex flex-wrap gap-4">
        <label>
          <input
            type="checkbox"
            checked={s.date_enabled}
            onChange={(e) =>
              onChange({
                ...s,
                date_enabled: e.target.checked,
                time_enabled: e.target.checked ? s.time_enabled : false,
              })
            }
          />{" "}
          তারিখ নির্বাচন চালু
        </label>
        <label>
          <input
            type="checkbox"
            checked={s.time_enabled}
            onChange={(e) =>
              onChange({
                ...s,
                time_enabled: e.target.checked,
                date_enabled: e.target.checked ? true : s.date_enabled,
              })
            }
          />{" "}
          সময় নির্বাচন চালু
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          তারিখ — প্রতি লাইনে YYYY-MM-DD
          <textarea
            aria-label="বুকিংয়ের তারিখগুলো"
            rows={4}
            value={dates}
            onChange={(e) => {
              setDates(e.target.value);
              onChange({
                ...s,
                dates: [
                  ...new Set(
                    e.target.value
                      .split("\n")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  ),
                ],
              });
            }}
            placeholder="2026-11-10"
          />
        </label>
        <label>
          সময় — প্রতি লাইনে 24-hour HH:mm
          <textarea
            aria-label="বুকিংয়ের সময়গুলো"
            rows={4}
            value={times}
            onChange={(e) => {
              setTimes(e.target.value);
              onChange({
                ...s,
                times: [
                  ...new Set(
                    e.target.value
                      .split("\n")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  ),
                ],
              });
            }}
            placeholder={"10:00\n10:30\n15:00"}
          />
        </label>
      </div>
      <p>
        গ্রাহক 12-hour AM/PM দেখবেন। পুরোনো তারিখ বা আজকের অতীত সময় নেওয়া যাবে না। নির্বাচন চূড়ান্ত
        appointment নয়; Admin নিশ্চিত করবেন।
      </p>
    </section>
  );
}
