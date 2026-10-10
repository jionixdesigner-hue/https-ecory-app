import { bookingDate, bookingTime, bookingStatus } from "@/lib/booking-format";
import { useState,useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@/lib/query";
import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useSession } from "@/lib/auth";
import { BDT, useTable, contentText } from "@/lib/store";
import { toast } from "sonner";

export function DoctorBooking({ doctor, bn, mode = "phone",openRequest=0,hideTrigger=false }: { doctor: Tables<"doctors">; bn: boolean; mode?: "phone" | "in_person";openRequest?:number;hideTrigger?:boolean }) {
  const { user, ready } = useSession();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  useEffect(()=>{if(openRequest>0)setOpen(true);},[openRequest]);
  const fee=mode==="phone"?doctor.consultation_fee:doctor.in_person_fee;
  const free = mode==="phone"?(doctor.consultation_free || fee===0):(doctor.in_person_free || fee===0);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const phone = String(f.get("phone")).replace(/[০-৯]/g, c => String("০১২৩৪৫৬৭৮৯".indexOf(c))).replace(/[^+\d]/g, "");
      const result = await supabase.rpc("request_doctor_booking_mode", {
        p_mode: mode,
        p_doctor: doctor.id, p_name: String(f.get("name")).trim(), p_phone: phone,
        p_age: (f.get("age") ? Number(f.get("age")) : null) as number, p_concern: String(f.get("concern") || ""),
        p_date: String(f.get("date")), p_time: String(f.get("time")), p_address: String(f.get("address") || ""),
      });
      if (result.error) {
        if (result.error.code === "PGRST202") throw new Error(bn ? "Booking ব্যবস্থা এখনো প্রস্তুত হয়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।" : "Bookings are not ready yet. Please try again shortly.");
        throw result.error;
      }
      toast.success(bn ? "Booking request জমা হয়েছে। সময় নিশ্চিত করে জানানো হবে।" : "Request submitted. Your appointment time will be confirmed.");
      setOpen(false);
      await client.invalidateQueries({ queryKey: ["my-doctor-bookings"] });
      await client.invalidateQueries({queryKey:["my-doctor-bookings-exists"]});
      await navigate({ to: "/doctor-booking/$id", params: { id: result.data } });
    } catch (error) { toast.error(error instanceof Error ? error.message : (error as { message?: string }).message || "Booking failed"); }
    finally { setBusy(false); }
  }
  return <div className="mt-4">
    {!hideTrigger&&<div className="flex items-center justify-between gap-3"><strong className="ecory-price text-lg">{free ? (bn ? "বিনামূল্যে" : "Free") : BDT(fee!)}</strong><button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="min-w-[60%] rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground">{bn ? "বুক করুন" : "Book consultation"}</button></div>}
    {open && <div className="mt-3 rounded-xl border p-4">
      {!ready ? <p>{bn ? "অপেক্ষা করুন…" : "Loading…"}</p> : !user ? <Link to="/profile" className="font-bold underline">{bn ? "Booking করতে আগে Login করুন" : "Sign in to book"}</Link> : <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm">{bn ? "রোগীর নাম" : "Patient name"}<input name="name" required minLength={2} maxLength={100} defaultValue={user.user_metadata?.["name"] || ""} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">{bn ? "মোবাইল নম্বর" : "Phone"}<input name="phone" required type="tel" maxLength={24} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
          <label className="text-sm">{bn ? "বয়স (ঐচ্ছিক)" : "Age (optional)"}<input name="age" type="number" min={0} max={120} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
          <label className="text-sm">{bn ? "তারিখ" : "Date"}<input name="date" type="date" min={today} required className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
          <label className="text-sm">{bn ? "সময়" : "Time"}<input name="time" type="time" required className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
        </div>
        <label className="block text-sm">{bn ? "ঠিকানা" : "Address"}<textarea name="address" required minLength={5} maxLength={1000} rows={2} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
        <label className="block text-sm">{bn ? "সমস্যার সংক্ষিপ্ত বিবরণ" : "Brief concern"}<textarea name="concern" maxLength={2000} rows={3} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
        <button disabled={busy} className="w-full rounded-lg bg-primary p-3 font-bold text-primary-foreground">{busy ? (bn ? "জমা হচ্ছে…" : "Submitting…") : (bn ? "Booking request পাঠান" : "Submit booking request")}</button>
      </form>}
    </div>}
  </div>;
}

export function MyDoctorBookings({ bn }: { bn: boolean }) {
  const { user } = useSession();
  const { data: doctors = [] } = useTable("doctors");
  const { data = [], error } = useQuery({ queryKey: ["my-doctor-bookings", user?.id], enabled: !!user, refetchInterval: 15000, refetchOnWindowFocus: true,
    queryFn: async () => { const r = await supabase.from("doctor_bookings").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }); if (r.error) throw r.error; return r.data; } });
  if (!user) return null;
  return <section className="mt-6 space-y-3">
    {error && <p>{bn ? "Booking তালিকা লোড হয়নি। পরে চেষ্টা করুন।" : "Could not load bookings. Try again later."}</p>}
    {!error && !data.length && <p>{bn ? "এখনো কোনো booking নেই।" : "No bookings yet."}</p>}
    {data.map(b => <div key={b.id} className="rounded-xl border bg-white p-3 text-sm"><strong>{b.patient_name}</strong><p>{contentText(doctors.find(d => d.id === b.doctor_id) || { name: "Doctor", name_en: "Doctor" }, "name", bn ? "bn" : "en")}</p><p>{bookingDate(b.preferred_date,bn)} · {bookingTime(b.preferred_time)}</p><p className="mt-2"><span className={`inline-block rounded-full border px-3 py-1 font-semibold ${b.status === "cancelled" ? "border-red-200 bg-red-50" : b.status === "confirmed" || b.status === "completed" ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}>{bookingStatus(b.status,bn)}</span><span className="ml-2">{bookingStatus(b.payment_status,bn)}</span></p><Link to="/doctor-booking/$id" params={{id:b.id}} className="mt-2 inline-block font-semibold underline">{bn?"বুকিং বিস্তারিত":"Booking details"}</Link>{b.admin_note && <p>{b.admin_note}</p>}</div>)}
  </section>;
}

