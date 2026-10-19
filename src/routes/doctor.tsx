import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Phone, ChevronRight, Stethoscope, Share2, Heart, ShieldCheck, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/Shell";
import { DoctorBooking } from "@/components/DoctorBooking";
import { BDT, contentText, pick, useStore, useTable } from "@/lib/store";
import { uiClient } from "@/lib/presentation";
import { useSession } from "@/lib/auth";
import { useQuery } from "@/lib/query";
export const Route = createFileRoute("/doctor")({
  staticData: { sitemap: true },
  head: () => ({ meta: [{ title: "ডাক্তারের পরামর্শ — ইকোরি" }, { name: "description", content: "ইকোরির ডাক্তারদের পরিচিতি ও পরামর্শ-সংক্রান্ত তথ্য দেখুন।" }, { property: "og:title", content: "ডাক্তারের পরামর্শ — ইকোরি" }, { property: "og:description", content: "ইকোরির ডাক্তারদের পরিচিতি ও পরামর্শ-সংক্রান্ত তথ্য দেখুন।" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  validateSearch: (s: Record<string, unknown>) => ({
    doctor: typeof s["doctor"] === "string" ? s["doctor"] : undefined,
  }),
  component: Doctor,
});
function Doctor() {
  const { doctor: id } = Route.useSearch();
  const { lang } = useStore();
  const bn = lang === "bn";
  const { user } = useSession();
  const { data: doctors = [], isLoading, error } = useTable("doctors");
  const [mode, setMode] = useState<"phone" | "in_person">("phone"),
    [tab, setTab] = useState<"info" | "experience">("info"),
    [open, setOpen] = useState(0),
    [calling, setCalling] = useState(false),
    [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    setMode("phone");
    setTab("info");
    setOpen(0);
  }, [id]);
  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem("ecory-saved-doctors") || "[]"));
    } catch {}
  }, []);
  const d = doctors.find((x) => x.id === id);
  const extra = d as unknown as Record<string, string> | undefined;
  const existing = useQuery({
    queryKey: ["my-doctor-bookings-exists", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const r = await uiClient
        .from("doctor_bookings")
        .select("id")
        .eq("user_id", user!.id)
        .limit(1);
      if (r.error) throw r.error;
      return !!r.data?.length;
    },
  });
  const text = (key: string) => extra?.[bn ? key : key + "_en"] || extra?.[key] || "";
  const fee = d ? (mode === "phone" ? d.consultation_fee : d.in_person_fee) : null;
  const free = (!!d && (mode === "phone" ? d.consultation_free : d.in_person_free)) || fee === 0;
  const price = (v: number | null, f: boolean) =>
    f || v === 0
      ? bn
        ? "বিনামূল্যে"
        : "Free"
      : v == null
        ? bn
          ? "নির্ধারিত নয়"
          : "Currently unavailable"
        : BDT(v);
  function start() {
    setTab("info");
    setOpen((x) => x + 1);
    requestAnimationFrame(() =>
      document
        .getElementById("doctor-checkout")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }
  async function call() {
    if (!d || calling) return;
    setCalling(true);
    try {
      const r = await uiClient.rpc("doctor_call_access", { _doctor: d.id });
      if (r.error || !r.data) {
        toast.info(
          bn
            ? "আগে বুকিং করুন। ফি থাকলে পেমেন্টের পরে কল করতে পারবেন।"
            : "Book first. Paid consultations require verified payment.",
        );
        start();
        return;
      }
      window.location.href = "tel:" + String(r.data).replace(/[^+\d]/g, "");
    } catch {
      toast.error(
        bn
          ? "কলের অনুমতি যাচাই হয়নি। আবার চেষ্টা করুন।"
          : "Could not verify call access. Please retry.",
      );
    } finally {
      setCalling(false);
    }
  }
  async function share() {
    try {
      if (navigator.share)
        await navigator.share({
          title: d ? contentText(d, "name", lang) : "Ecory",
          url: location.href,
        });
      else {
        await navigator.clipboard.writeText(location.href);
        toast.success(bn ? "লিংক কপি হয়েছে" : "Link copied");
      }
    } catch {}
  }
  const footer = d ? (
    <div className="flex items-center gap-3 rounded-full border bg-white p-2 pl-5 shadow-sm">
      <strong className="ecory-price min-w-0 flex-1 text-lg">{price(fee, free)}</strong>
      <button
        disabled={fee == null && !free}
        onClick={start}
        className="min-w-[58%] rounded-full bg-primary px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
      >
        {bn ? "বুক করুন" : "Book now"}
      </button>
    </div>
  ) : undefined;
  return (
    <Shell
      title={bn ? "ডাক্তার" : "Doctor"}
      onBack={open ? () => setOpen(0) : undefined}
      hideNavigation={!!d}
      bottomBar={footer}
      headerAction={
        d ? (
          <div className="flex gap-3">
            <button
              aria-label="Save doctor"
              onClick={() => {
                const a = saved.includes(d.id) ? saved.filter((x) => x !== d.id) : [...saved, d.id];
                setSaved(a);
                localStorage.setItem("ecory-saved-doctors", JSON.stringify(a));
              }}
            >
              <Heart size={21} fill={saved.includes(d.id) ? "currentColor" : "none"} />
            </button>
            <button aria-label="Share doctor" onClick={() => void share()}>
              <Share2 size={21} />
            </button>
          </div>
        ) : undefined
      }
    >
      {isLoading && <p>{bn ? "লোড হচ্ছে…" : "Loading…"}</p>}
      {error && <p>{bn ? "ডাক্তার তালিকা লোড হয়নি" : "Could not load doctors"}</p>}
      {!id && (
        <div className="grid grid-cols-2 gap-3">
          {doctors.map((x) => (
            <Link
              key={x.id}
              to="/doctor"
              search={{ doctor: x.id }}
              className="rounded-2xl border bg-white p-3"
            >
              {x.photo ? (
                <img
                  src={x.photo}
                  alt={contentText(x, "name", lang)}
                  className="aspect-square w-full rounded-xl object-cover"
                />
              ) : (
                <Stethoscope className="aspect-square h-28 w-full text-primary" />
              )}
              <h2 className="mt-2 text-sm font-semibold">{contentText(x, "name", lang)}</h2>
              <p className="mt-1 text-xs">{pick(x, "specialty", lang)}</p>
              <div className="mt-3 flex items-center justify-between">
                <strong className="ecory-price text-sm">
                  {price(x.consultation_fee, x.consultation_free)}
                </strong>
                <ChevronRight size={17} />
              </div>
            </Link>
          ))}
        </div>
      )}
      {id && !isLoading && !d && <p>{bn ? "ডাক্তার পাওয়া যায়নি" : "Doctor not found"}</p>}
      {d && (
        <>
          <section className="rounded-2xl border bg-white p-4">
            <div className="flex gap-4">
              {d.photo && (
                <img src={d.photo} alt="" className="h-28 w-24 rounded-xl object-cover" />
              )}
              <div>
                <h2 className="text-lg font-semibold">{contentText(d, "name", lang)}</h2>
                <p className="mt-2 text-sm">{contentText(d, "degree", lang)}</p>
                <p className="mt-2 text-xs font-semibold text-primary">
                  {pick(d, "specialty", lang)}
                </p>
              </div>
            </div>
            {text("certification") && (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm">
                <ShieldCheck size={18} />
                {text("certification")}
              </p>
            )}
          </section>
          <div className="my-4 flex rounded-full bg-black/5 p-1">
            {(["info", "experience"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 rounded-full py-2 text-sm ${tab === t ? "bg-white font-semibold" : ""}`}
              >
                {t === "info"
                  ? bn
                    ? "তথ্য"
                    : "Information"
                  : bn
                    ? "অভিজ্ঞতা ও যোগ্যতা"
                    : "Experience & qualifications"}
              </button>
            ))}
          </div>
          {tab === "experience" ? (
            <section className="space-y-4 rounded-2xl border bg-white p-4">
              {[
                [bn ? "অভিজ্ঞতা" : "Experience", contentText(d, "experience", lang)],
                [bn ? "শিক্ষাগত যোগ্যতা" : "Qualifications", contentText(d, "degree", lang)],
                [
                  bn ? "প্রশিক্ষণ" : "Training",
                  extra?.[bn ? "training_bn" : "training_en"] || extra?.["training_bn"],
                ],
                [
                  bn ? "সেবার বিষয়" : "Services",
                  extra?.[bn ? "services_bn" : "services_en"] || extra?.["services_bn"],
                ],
                [
                  bn ? "ভাষা" : "Languages",
                  extra?.[bn ? "languages_bn" : "languages_en"] || extra?.["languages_bn"],
                ],
                [bn ? "কর্মস্থল" : "Workplace", contentText(d, "workplace", lang)],
              ]
                .filter((x) => x[1])
                .map(([a, b]) => (
                  <div key={a}>
                    <h3 className="text-sm font-semibold">{a}</h3>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{b}</p>
                  </div>
                ))}
              {extra?.["certification_image"] && (
                <img
                  src={extra["certification_image"]}
                  alt={bn ? "পেশাগত সনদ" : "Professional certificate"}
                  className="w-full rounded-xl object-contain"
                />
              )}
            </section>
          ) : (
            <>
              {pick(d, "bio", lang) && (
                <p className="my-4 whitespace-pre-line text-sm leading-relaxed">
                  {pick(d, "bio", lang)}
                </p>
              )}
              {contentText(d, "workplace", lang) && (
                <p className="my-3 flex gap-2 text-sm">
                  <MapPin size={17} />
                  {contentText(d, "workplace", lang)}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                {(["phone", "in_person"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setMode(m);
                      setOpen(0);
                    }}
                    className={`rounded-xl border p-3 text-left text-sm ${mode === m ? "border-primary bg-primary-soft" : "bg-white"}`}
                  >
                    <span className="block">
                      {m === "phone"
                        ? bn
                          ? "ফোনে পরামর্শ"
                          : "Phone consultation"
                        : bn
                          ? "সরাসরি দেখান"
                          : "In-person visit"}
                    </span>
                    <strong className="ecory-price mt-2 block">
                      {m === "phone"
                        ? price(d.consultation_fee, d.consultation_free)
                        : price(d.in_person_fee, d.in_person_free)}
                    </strong>
                  </button>
                ))}
              </div>
              <p className="my-3 rounded-xl bg-white p-3 text-sm">
                {bn
                  ? "বুকিংয়ের পরে serial অনুযায়ী তারিখ ও সময় নিশ্চিত করে SMS-এ জানানো হবে।"
                  : "Your appointment date, time and serial will be confirmed after booking."}
              </p>
              {mode === "phone" && (
                <button
                  onClick={() => void call()}
                  disabled={calling}
                  className="my-3 flex w-full items-center justify-center gap-2 rounded-full border border-primary bg-white p-3 text-sm font-semibold"
                >
                  <Phone size={17} />
                  {bn ? "কল করুন" : "Call doctor"}
                </button>
              )}
              <div id="doctor-checkout">
                <DoctorBooking
                  key={d.id + mode}
                  doctor={d}
                  bn={bn}
                  mode={mode}
                  openRequest={open}
                  hideTrigger
                />
              </div>
            </>
          )}
        </>
      )}
      {existing.data && (
        <Link
          to="/doctor-bookings"
          className="mt-6 block rounded-full border bg-white p-3 text-center text-sm font-semibold"
        >
          {bn ? "আমার বুকিং" : "My bookings"}
        </Link>
      )}
    </Shell>
  );
}
