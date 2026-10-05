import { useState } from "react";
import { DoctorBooking, MyDoctorBookings } from "@/components/DoctorBooking";
import { whatsappLink } from "@/lib/whatsapp";
import { EditableIcon } from "@/lib/presentation";
import { createFileRoute } from "@tanstack/react-router";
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
  const [freeOnly, setFreeOnly] = useState(false);
  const visible = data.filter(d => !freeOnly || d.consultation_free || d.consultation_fee === 0);
  return (
    <Shell title={t("doctor")}>
      <div className="mb-4 flex gap-2"><button className={`rounded-lg border px-4 py-2 font-bold ${!freeOnly ? "bg-primary-soft" : "bg-white"}`} onClick={() => setFreeOnly(false)}>{lang === "bn" ? "সকল Doctor" : "All doctors"}</button><button className={`rounded-lg border px-4 py-2 font-bold ${freeOnly ? "bg-primary-soft" : "bg-white"}`} onClick={() => setFreeOnly(true)}>{lang === "bn" ? "বিনামূল্যে পরামর্শ" : "Free consultations"}</button></div>
      {isLoading && <p>{lang === "bn" ? "লোড হচ্ছে…" : "Loading…"}</p>}
      {error && <p>{lang === "bn" ? "Doctor তালিকা লোড হয়নি।" : "Could not load doctors."}</p>}
      {!isLoading && !error && !visible.length && <p>{lang === "bn" ? "এই মুহূর্তে কোনো Doctor তালিকাভুক্ত নেই।" : "No doctors listed for this option."}</p>}
      <div className="space-y-4">
        {visible.map((d) => (
          <div key={d.id} className="rounded-4xl bg-card p-5 shadow-soft">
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
                <p className="text-sm text-primary">{contentText(d, "degree", lang)}</p>
                <p className="text-sm text-muted-foreground">{pick(d, "specialty", lang)}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-2xl bg-muted p-3">
                <p className="text-xs text-muted-foreground">{t("experience")}</p>
                <p className="font-semibold">{contentText(d, "experience", lang)}</p>
              </div>
              <div className="rounded-2xl bg-muted p-3">
                <p className="text-xs text-muted-foreground">{t("schedule")}</p>
                <p className="font-semibold">{contentText(d, "schedule", lang)}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-lg border border-primary/25 bg-primary-soft px-4 py-3">
              <span>{lang === "bn" ? "পরামর্শ ফি" : "Consultation fee"}</span>
              <strong>{(d.consultation_free || d.consultation_fee === 0) ? (lang === "bn" ? "বিনামূল্যে" : "Free") : d.consultation_fee != null ? BDT(d.consultation_fee) : (lang === "bn" ? "ফি জানতে কল করুন" : "Call for fee")}</strong>
            </div>
            <DoctorBooking doctor={d} bn={lang === "bn"} />
            <div className="mt-4 grid grid-cols-2 gap-2">
              {d.phone && (
                <a
                  href={`tel:${d.phone}`}
                  className="flex items-center justify-center gap-2 rounded-full bg-ink py-3 font-semibold text-background"
                >
                  <EditableIcon name="icon_phone"><Phone className="h-4 w-4" /></EditableIcon>
                  {lang === "bn" ? "পরামর্শের জন্য কল" : "Call doctor"}
                </a>
              )}
              {d.whatsapp && whatsappLink(d.whatsapp) && (
                <a
                  href={whatsappLink(d.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-full bg-primary py-3 font-semibold text-primary-foreground"
                >
                  <EditableIcon name="icon_message_circle"><MessageCircle className="h-4 w-4" /></EditableIcon>
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
      <MyDoctorBookings bn={lang === "bn"} />
    </Shell>
  );
}
