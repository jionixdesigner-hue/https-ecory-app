import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useSession } from "@/lib/auth";
import { BDT, useTable, contentText } from "@/lib/store";
import { toast } from "sonner";

export function DoctorBooking({ doctor, bn }: { doctor: Tables<"doctors">; bn: boolean }) {
  const { user, ready } = useSession();
  const client = useQueryClient();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const free = doctor.consultation_free || doctor.consultation_fee === 0;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const payment = /^https:\/\//i.test(doctor.consultation_payment_url || "") ? doctor.consultation_payment_url : "";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const phone = String(f.get("phone")).replace(/[০-৯]/g, c => String("০১২৩৪৫৬৭৮৯".indexOf(c))).replace(/[^+\d]/g, "");
      const result = await supabase.rpc("request_doctor_booking", {
        p_doctor: doctor.id, p_name: String(f.get("name")).trim(), p_phone: phone,
        p_age: f.get("age") ? Number(f.get("age")) : null, p_concern: String(f.get("concern") || ""),
        p_date: String(f.get("date")), p_time: String(f.get("time")),
      });
      if (result.error) throw result.error;
      toast.success(bn ? "Booking request জমা হয়েছে। সময় নিশ্চিত করে জানানো হবে।" : "Request submitted. Your appointment time will be confirmed.");
      setOpen(false);
      await client.invalidateQueries({ queryKey: ["my-doctor-bookings"] });
    } catch (error) { toast.error(error instanceof Error ? error.message : (error as { message?: string }).message || "Booking failed"); }
    finally { setBusy(false); }
  }
  return <div className="mt-4">
    <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full rounded-xl bg-primary py-3 font-bold text-primary-foreground">{free ? (bn ? "বিনামূল্যে পরামর্শ বুক করুন" : "Book free consultation") : (bn ? "পরামর্শ বুক করুন" : "Book consultation")}</button>
    {open && <div className="mt-3 rounded-xl border p-4">
      {!ready ? <p>{bn ? "অপেক্ষা করুন…" : "Loading…"}</p> : !user ? <Link to="/profile" className="font-bold underline">{bn ? "Booking করতে আগে Login করুন" : "Sign in to book"}</Link> : <form onSubmit={submit} className="space-y-3">
        <p className="text-sm">{bn ? "উপরের Doctor schedule দেখে পছন্দের সময় দিন। এটি booking request; নিশ্চিত appointment নয়।" : "Check the doctor's schedule above and request a time. Confirmation is required."}</p>
        <label className="block text-sm">{bn ? "রোগীর নাম" : "Patient name"}<input name="name" required minLength={2} maxLength={100} defaultValue={user.user_metadata?.["name"] || ""} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">{bn ? "মোবাইল নম্বর" : "Phone"}<input name="phone" required type="tel" maxLength={24} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
          <label className="text-sm">{bn ? "বয়স (ঐচ্ছিক)" : "Age (optional)"}<input name="age" type="number" min={0} max={120} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
          <label className="text-sm">{bn ? "পছন্দের তারিখ" : "Preferred date"}<input name="date" type="date" min={today} required className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
          <label className="text-sm">{bn ? "পছন্দের সময় (বাংলাদেশ)" : "Preferred time (Bangladesh)"}<input name="time" type="time" required className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
        </div>
        <label className="block text-sm">{bn ? "সমস্যার সংক্ষিপ্ত বিবরণ" : "Brief concern"}<textarea name="concern" maxLength={2000} rows={3} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
        <p className="font-bold">{bn ? "পরামর্শ ফি: " : "Fee: "}{free ? (bn ? "বিনামূল্যে" : "Free") : doctor.consultation_fee == null ? (bn ? "নিশ্চিত করার সময় জানানো হবে" : "To be confirmed") : BDT(doctor.consultation_fee)}</p>
        {!free && <p className="text-sm">{bn ? "Booking request দিতে এখন payment লাগবে না। ফি দেওয়ার পদ্ধতি নিশ্চিত করে নিন।" : "No payment is required to request a booking. Confirm payment arrangements first."}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-primary p-3 font-bold text-primary-foreground">{busy ? (bn ? "জমা হচ্ছে…" : "Submitting…") : (bn ? "Booking request পাঠান" : "Submit booking request")}</button>
      </form>}
    </div>}
    {!free && payment && <a href={payment} target="_blank" rel="noopener noreferrer" className="mt-3 block rounded-xl border border-primary p-3 text-center font-bold">{bn ? "পরামর্শ ফি দিন" : "Pay consultation fee"}</a>}
    {!free && payment && <p className="mt-1 text-xs">{bn ? "Payment-এর রসিদ রাখুন; যাচাইয়ের পরে payment status আপডেট হবে।" : "Keep your receipt; payment status updates after verification."}</p>}
  </div>;
}

export function MyDoctorBookings({ bn }: { bn: boolean }) {
  const { user } = useSession();
  const { data: doctors = [] } = useTable("doctors");
  const { data = [], error } = useQuery({ queryKey: ["my-doctor-bookings", user?.id], enabled: !!user,
    queryFn: async () => { const r = await supabase.from("doctor_bookings").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }); if (r.error) throw r.error; return r.data; } });
  if (!user) return null;
  const labels: Record<string,string> = { requested:"অনুরোধ জমা", confirmed:"নিশ্চিত", completed:"সম্পন্ন", cancelled:"বাতিল", unpaid:"ফি বাকি", paid:"ফি পরিশোধিত", free:"বিনামূল্যে" };
  return <section className="mt-6 space-y-3"><h2 className="font-bold">{bn ? "আমার Doctor booking" : "My consultation requests"}</h2>
    {error && <p>{bn ? "Booking তালিকা লোড হয়নি। পরে চেষ্টা করুন।" : "Could not load bookings. Try again later."}</p>}
    {!error && !data.length && <p>{bn ? "এখনো কোনো booking নেই।" : "No bookings yet."}</p>}
    {data.map(b => <div key={b.id} className="rounded-xl border bg-white p-3 text-sm"><strong>{b.patient_name}</strong><p>{contentText(doctors.find(d => d.id === b.doctor_id) || { name: "Doctor", name_en: "Doctor" }, "name", bn ? "bn" : "en")}</p><p>{b.preferred_date} · {b.preferred_time.slice(0,5)} (UTC+6)</p><p>{bn ? labels[b.status] : b.status} · {bn ? labels[b.payment_status] : b.payment_status}</p>{b.admin_note && <p>{b.admin_note}</p>}</div>)}
  </section>;
}
