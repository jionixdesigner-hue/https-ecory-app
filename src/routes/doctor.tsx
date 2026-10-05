import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { DoctorBooking } from "@/components/DoctorBooking";
import { whatsappLink } from "@/lib/whatsapp";
import { EditableIcon } from "@/lib/presentation";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Phone, MessageCircle, Stethoscope } from "lucide-react";
import { Shell } from "@/components/Shell";
import { BDT, pick, contentText, useStore, useTable } from "@/lib/store";

export const Route = createFileRoute("/doctor")({
  head: () => ({
    meta: [
      { title: "ডাক্তারের সাথে কথা বলুন — ইকোরি" },
      {
        name: "description",
        content: "আমাদের ডাক্তারের সাথে সরাসরি কল বা WhatsApp-এ কথা বলে প্রাকৃতিক সমাধান নিন।",
      },
      { property: "og:title", content: "ডাক্তারের সাথে কথা বলুন — ইকোরি" },
      {
        property: "og:description",
        content: "আমাদের ডাক্তারের সাথে সরাসরি কল বা WhatsApp-এ কথা বলে প্রাকৃতিক সমাধান নিন।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Doctor,
});

function Doctor() {
  const { t, lang } = useStore();
  const { data = [], isLoading, error } = useTable("doctors");
  const {user}=useSession();
  const bookings=useQuery({queryKey:["my-doctor-bookings-exists",user?.id],enabled:!!user,refetchInterval:15000,queryFn:async()=>{const r=await supabase.from("doctor_bookings").select("id").eq("user_id",user!.id).limit(1);if(r.error)throw r.error;return !!r.data.length;}});
  const payments=useQuery({queryKey:["doctor-paid-access",user?.id],enabled:!!user,refetchInterval:15000,queryFn:async()=>{const r=await supabase.from("doctor_bookings").select("doctor_id,payment_status,status").eq("user_id",user!.id).eq("payment_status","paid").neq("status","cancelled");if(r.error)throw r.error;return r.data;}});
  function requestCall(d: typeof data[number],e:React.MouseEvent<HTMLAnchorElement>){
   if(d.consultation_free || d.consultation_fee===0 || payments.data?.some(b=>b.doctor_id===d.id))return;
   e.preventDefault();
   if(!user){toast.info(lang==="bn"?"আগে লগইন করে বুকিং করুন।":"Sign in and book first.");return;}
   if(d.consultation_fee==null){toast.info(lang==="bn"?"এই Doctor-এর ফি এখনো নির্ধারিত হয়নি।":"Fee has not been configured.");return;}
   const url=d.consultation_payment_url||"";
   if(/^https:\/\//.test(url))window.open(url,"_blank","noopener,noreferrer");
   else toast.info(lang==="bn"?"আগে বুকিং করুন। পেমেন্ট লিংক এখনো দেওয়া হয়নি।":"Book first. Payment link is not configured yet.");
  }
  const visible = data;
  return (
    <Shell title={t("doctor")}>
      <div className="mb-4"><h2 className="text-base font-semibold">{lang === "bn" ? "আমাদের Doctor-গণ" : "Our doctors"}</h2><p className="mt-1 text-sm">{lang === "bn" ? "Doctor-এর পরিচিতি ও অভিজ্ঞতা দেখে বুক করুন।" : "Choose a doctor by profile and experience."}</p></div>
      {isLoading && <p>{lang === "bn" ? "লোড হচ্ছে…" : "Loading…"}</p>}
      {error && <p>{lang === "bn" ? "Doctor তালিকা লোড হয়নি।" : "Could not load doctors."}</p>}
      {!isLoading && !error && !visible.length && <p>{lang === "bn" ? "এই মুহূর্তে কোনো Doctor তালিকাভুক্ত নেই।" : "No doctors listed for this option."}</p>}
      <div className="space-y-4">
        {visible.map((d) => (
          <div key={d.id} className="rounded-2xl border border-black/10 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-4">
              {d.photo ? (
                <img
                  src={d.photo}
                  alt={contentText(d, "name", lang)}
                  className="h-20 w-20 shrink-0 rounded-3xl object-cover"
                />
              ) : (
                <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-primary-soft">
                  <EditableIcon name="icon_stethoscope"><Stethoscope className="h-9 w-9 text-accent-foreground" /></EditableIcon>
                </span>
              )}
              <div className="min-w-0">
                <h2 className="text-lg font-extrabold">{contentText(d, "name", lang)}</h2>
                <p className="text-sm text-black">{contentText(d, "degree", lang)}</p>
                <p className="text-sm text-muted-foreground">{pick(d, "specialty", lang)}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-[#f7f8f5] p-3">
                <p className="text-xs text-muted-foreground">{t("experience")}</p>
                <p className="font-semibold">{contentText(d, "experience", lang)}</p>
              </div>
              <div className="rounded-xl bg-[#f7f8f5] p-3">
                <p className="text-xs text-muted-foreground">{t("schedule")}</p>
                <p className="font-semibold">{contentText(d, "schedule", lang)}</p>
              </div>
            </div>
            {(d.consultation_free || d.consultation_fee != null) && <DoctorBooking doctor={d} bn={lang === "bn"} />}
            <div className="mt-4 grid grid-cols-2 gap-2">
              {d.phone && (
                <a
                  href={`tel:${d.phone}`}
                  onClick={(e)=>requestCall(d,e)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-black/10 bg-white py-2.5 text-sm font-semibold text-black"
                >
                  <EditableIcon name="icon_phone"><Phone className="h-4 w-4" /></EditableIcon>
                  {(d.consultation_free || d.consultation_fee===0 || payments.data?.some(b=>b.doctor_id===d.id)) ? (lang === "bn" ? "পরামর্শের জন্য কল" : "Call doctor") : (lang === "bn" ? "আগে ফি দিন" : "Pay before calling")}
                </a>
              )}
              {d.whatsapp && whatsappLink(d.whatsapp) && (
                <a
                  href={whatsappLink(d.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-black/10 bg-white py-2.5 text-sm font-semibold text-black"
                >
                  <EditableIcon name="icon_message_circle"><MessageCircle className="h-4 w-4" /></EditableIcon>
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
      {bookings.data && <Link to="/doctor-bookings" className="mt-6 block rounded-xl border bg-white px-4 py-3 text-center text-sm font-semibold">{lang === "bn" ? "আমার বুকিং" : "My bookings"}</Link>}
    </Shell>
  );
}
