import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  Award,
  Camera,
  ChevronLeft,
  CircleDollarSign,
  Languages,
  Loader2,
  MapPin,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AdminDoctorSchedule } from "@/components/AdminDoctorSchedule";
import { scheduleError } from "@/lib/doctor-schedule";
import { clearAll, flagFields } from "@/lib/field-validation";
import { useAppBack } from "@/lib/app-back";

type Row = Record<string, unknown>;
type Lang = "bn" | "en";
type FieldDef = {
  /** Bangla column, or the only column for fields with one language. */
  key: string;
  /** English column, when the field has both languages. */
  en?: string;
  label: string;
  enLabel?: string;
  kind?: "text" | "area" | "number" | "date" | "tel";
  ph?: string;
  hint?: string;
  wide?: boolean;
};
type SectionId = "intro" | "chamber" | "qualification" | "media";

const SECTIONS: {
  id: SectionId;
  label: string;
  sub: string;
  icon: typeof UserRound;
  fields: FieldDef[];
}[] = [
  {
    id: "intro",
    label: "পরিচিতি",
    sub: "নাম, পদবি ও ডাক্তার সম্পর্কে",
    icon: UserRound,
    fields: [
      { key: "name", en: "name_en", label: "নাম", enLabel: "Name" },
      { key: "designation", en: "designation_en", label: "পদবি / ভূমিকা", enLabel: "Designation" },
      { key: "specialty_bn", en: "specialty_en", label: "বিশেষজ্ঞতা", enLabel: "Specialty" },
      { key: "degree", en: "degree_en", label: "ডিগ্রি", enLabel: "Degree" },
      {
        key: "experience",
        en: "experience_en",
        label: "অভিজ্ঞতা",
        enLabel: "Experience",
        ph: "যেমন: ৭ বছর",
      },
      {
        key: "languages_bn",
        en: "languages_en",
        label: "যে ভাষায় কথা বলেন",
        enLabel: "Languages",
        ph: "যেমন: বাংলা, ইংরেজি",
      },
      {
        key: "bio_bn",
        en: "bio_en",
        label: "ডাক্তার সম্পর্কে",
        enLabel: "About the doctor",
        kind: "area",
        wide: true,
      },
    ],
  },
  {
    id: "chamber",
    label: "চেম্বার ও বুকিং",
    sub: "যোগাযোগ, সময় ও বুকিংয়ের নিয়ম",
    icon: MapPin,
    fields: [
      { key: "phone", label: "ফোন", kind: "tel", ph: "01XXXXXXXXX" },
      { key: "whatsapp", label: "WhatsApp", kind: "tel", ph: "8801XXXXXXXXX" },
      {
        key: "workplace",
        en: "workplace_en",
        label: "চেম্বারের ঠিকানা",
        enLabel: "Chamber address",
        kind: "area",
        wide: true,
      },
      {
        key: "schedule",
        en: "schedule_en",
        label: "সাধারণ সময়",
        enLabel: "Schedule",
        ph: "যেমন: শনি–বৃহস্পতি, সন্ধ্যা ৬টা–৯টা",
      },
      {
        key: "in_person_schedule",
        en: "in_person_schedule_en",
        label: "সরাসরি দেখার সময়",
        enLabel: "In-person hours",
        ph: "যেমন: সকাল ১০টা – সন্ধ্যা ৬টা",
      },
      {
        key: "consultation_minutes",
        label: "এক রোগীতে গড় সময় (মিনিট)",
        kind: "number",
        ph: "20",
      },
      { key: "doctor_code", label: "ডাক্তার কোড", ph: "যেমন: JS01" },
      {
        key: "consultation_note",
        en: "consultation_note_en",
        label: "বুকিংয়ের আগে রোগী যা জানবেন",
        enLabel: "Booking guidance",
        kind: "area",
        wide: true,
      },
    ],
  },
  {
    id: "qualification",
    label: "যোগ্যতা",
    sub: "শিক্ষা, প্রশিক্ষণ, সনদ ও সেবা",
    icon: Award,
    fields: [
      {
        key: "education",
        en: "education_en",
        label: "শিক্ষাগত যোগ্যতা",
        enLabel: "Education",
        kind: "area",
        wide: true,
        hint: "প্রতি লাইনে একটি",
      },
      {
        key: "training_bn",
        en: "training_en",
        label: "প্রশিক্ষণ ও পেশাগত অভিজ্ঞতা",
        enLabel: "Training and experience",
        kind: "area",
        wide: true,
      },
      {
        key: "certification",
        en: "certification_en",
        label: "সনদ / রেজিস্ট্রেশন",
        enLabel: "Certification",
        wide: true,
      },
      {
        key: "achievements",
        en: "achievements_en",
        label: "অর্জন",
        enLabel: "Achievements",
        kind: "area",
      },
      {
        key: "services_bn",
        en: "services_en",
        label: "যে বিষয়ে পরামর্শ দেন",
        enLabel: "Services",
        kind: "area",
        hint: "প্রতি লাইনে একটি",
      },
    ],
  },
  {
    id: "media",
    label: "ছবি ও রেটিং",
    sub: "প্রোফাইল ছবি, সনদের ছবি ও সংখ্যা",
    icon: Camera,
    fields: [
      {
        key: "profile_rating",
        label: "গড় রেটিং (০–৫)",
        kind: "number",
        hint: "যাচাই করা তথ্য না থাকলে ফাঁকা রাখুন",
      },
      { key: "profile_review_count", label: "রিভিউ সংখ্যা", kind: "number" },
      { key: "patients_seen", label: "রোগী দেখেছেন", kind: "number" },
      { key: "joined_on", label: "যোগদানের তারিখ", kind: "date" },
    ],
  },
];

/** Columns this editor owns. Fee and payment columns live in "ফি ও পেমেন্ট". */
const OWNED = [
  ...SECTIONS.flatMap((s) => s.fields.flatMap((f) => (f.en ? [f.key, f.en] : [f.key]))),
  "availability",
  "photo",
  "profile_position",
  "certification_image",
  "booking_schedule",
];
const NUMBERS = new Set([
  "consultation_minutes",
  "profile_rating",
  "profile_review_count",
  "patients_seen",
]);
const str = (v: unknown) => (v == null ? "" : String(v));
const sectionOf = (key: string) =>
  SECTIONS.find((s) => s.fields.some((f) => f.key === key || f.en === key))?.id ?? "intro";

function AutoArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 360)}px`;
  }, [props.value]);
  return <textarea ref={ref} rows={2} {...props} />;
}

export function AdminDoctorEditor({
  initial,
  onDone,
  onOpenPayments,
  renderUpload,
}: {
  initial: Row;
  onDone: (saved: boolean) => void;
  onOpenPayments?: (() => void) | undefined;
  renderUpload: (opts: {
    folder: string;
    value: string;
    onChange: (url: string) => void;
  }) => ReactNode;
}) {
  const [v, setV] = useState<Row>(initial);
  const [lang, setLang] = useState<Lang>("bn");
  const [section, setSection] = useState<SectionId>("intro");
  const [saving, setSaving] = useState(false);
  const [bad, setBad] = useState<Set<SectionId>>(new Set());
  const root = useRef<HTMLDivElement>(null);
  const isNew = !initial["id"];
  const changed = useMemo(
    () => OWNED.filter((k) => JSON.stringify(v[k] ?? null) !== JSON.stringify(initial[k] ?? null)),
    [v, initial],
  );
  const dirty = changed.length > 0;
  const back = () => {
    if (dirty && !confirm("পরিবর্তন সেভ হয়নি। তবুও ফিরে যাবেন?")) return;
    onDone(false);
  };
  useAppBack(back, true, 30, "ডাক্তারের তালিকা");
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useLayoutEffect(() => {
    root.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);

  const set = (key: string, value: unknown) => setV((cur) => ({ ...cur, [key]: value }));
  const missingEn = SECTIONS.flatMap((s) => s.fields).filter(
    (f) => f.en && str(v[f.key]).trim() && !str(v[f.en]).trim(),
  ).length;
  const current = SECTIONS.find((s) => s.id === section)!;

  async function save() {
    const errors: Record<string, string | false> = {
      name: !str(v["name"]).trim() && "ডাক্তারের নাম লিখুন",
      phone:
        !!str(v["phone"]).trim() &&
        !/^(\+?88)?01\d{9}$/.test(str(v["phone"]).replace(/[\s-]/g, "")) &&
        "সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)",
      whatsapp:
        !!str(v["whatsapp"]).trim() &&
        !/^\+?\d{11,15}$/.test(str(v["whatsapp"]).replace(/[\s-]/g, "")) &&
        "শুধু নম্বর দিন, যেমন 8801XXXXXXXXX",
      profile_rating:
        v["profile_rating"] != null &&
        !(Number(v["profile_rating"]) >= 0 && Number(v["profile_rating"]) <= 5) &&
        "০ থেকে ৫-এর মধ্যে দিন",
      profile_review_count:
        v["profile_review_count"] != null &&
        !(Number(v["profile_review_count"]) >= 0) &&
        "০ বা তার বেশি দিন",
      patients_seen:
        v["patients_seen"] != null && !(Number(v["patients_seen"]) >= 0) && "০ বা তার বেশি দিন",
      consultation_minutes:
        v["consultation_minutes"] != null &&
        !(Number(v["consultation_minutes"]) > 0) &&
        "১ মিনিট বা বেশি দিন",
    };
    const wrong = Object.entries(errors)
      .filter(([, m]) => m)
      .map(([k]) => sectionOf(k));
    if (wrong.length) {
      setBad(new Set(wrong));
      // English-only fields never fail validation, so show Bangla where the errors are.
      setLang("bn");
      const target = wrong.includes(section) ? section : wrong[0]!;
      setSection(target);
      window.setTimeout(() => flagFields(errors, root.current), 40);
      return;
    }
    setBad(new Set());
    const scheduleIssue = scheduleError(v["booking_schedule"]);
    if (scheduleIssue) {
      setSection("chamber");
      return void toast.error(scheduleIssue);
    }
    if (!dirty) return void onDone(false);
    const patch = Object.fromEntries(
      (isNew ? OWNED.filter((k) => v[k] !== undefined) : changed).map((k) => {
        const value = v[k];
        if (typeof value === "string") return [k, value.trim()];
        return [k, value ?? null];
      }),
    );
    setSaving(true);
    try {
      const r = isNew
        ? await supabase.from("doctors").insert(patch as never)
        : await supabase
            .from("doctors")
            .update(patch as never)
            .eq("id", String(initial["id"]));
      if (r.error) throw r.error;
      toast.success(isNew ? "ডাক্তার যোগ হয়েছে। ফি ঠিক করতে “ফি ও পেমেন্ট” খুলুন।" : "সেভ হয়েছে");
      onDone(true);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const control = (f: FieldDef) => {
    const key = lang === "en" && f.en ? f.en : f.key;
    const value = str(v[key]);
    const common = {
      "data-check": key,
      "data-admin-translation-field": key,
      className: "eca-doc-input",
      placeholder: lang === "en" && f.en ? "" : f.ph,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const raw = e.target.value;
        if (NUMBERS.has(key))
          set(
            key,
            raw.trim() === ""
              ? null
              : key === "profile_rating"
                ? Number(raw)
                : Math.round(Number(raw)),
          );
        else if (f.kind === "date") set(key, raw || null);
        else set(key, raw);
      },
    };
    if (f.kind === "area") return <AutoArea {...common} value={value} />;
    return (
      <input
        {...common}
        value={value}
        type={
          f.kind === "number"
            ? "number"
            : f.kind === "date"
              ? "date"
              : f.kind === "tel"
                ? "tel"
                : "text"
        }
        inputMode={f.kind === "number" ? "decimal" : f.kind === "tel" ? "tel" : undefined}
        step={key === "profile_rating" ? "0.1" : undefined}
      />
    );
  };

  const availability = str(v["availability"]) || "unknown";
  return (
    <div ref={root} className="eca-page eca-doc">
      <header className="eca-doc-top">
        <button
          type="button"
          className="eca-doc-back"
          onClick={back}
          aria-label="তালিকায় ফিরে যান"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="eca-doc-avatar">
          {str(v["photo"]) ? (
            <img
              src={str(v["photo"])}
              alt=""
              style={{ objectPosition: str(v["profile_position"]) || "center top" }}
            />
          ) : (
            <Stethoscope size={22} />
          )}
        </div>
        <div className="eca-doc-id">
          <h3>{str(v["name"]).trim() || (isNew ? "নতুন ডাক্তার" : "নাম দেওয়া নেই")}</h3>
          <p>
            {[str(v["specialty_bn"]), str(v["degree"])].filter(Boolean).join(" · ") ||
              "বিশেষজ্ঞতা ও ডিগ্রি দিন"}
          </p>
        </div>
        <div className="eca-doc-status" role="radiogroup" aria-label="এখনকার অবস্থা">
          {(
            [
              ["online", "অনলাইন"],
              ["offline", "অফলাইন"],
              ["unknown", "লুকানো"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={availability === key}
              data-state={key}
              className={availability === key ? "is-on" : ""}
              onClick={() => set("availability", key)}
            >
              <i />
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="eca-doc-bar">
        <nav className="eca-doc-tabs" aria-label="ডাক্তারের তথ্যের অংশ">
          {SECTIONS.map((s, i) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                aria-current={section === s.id ? "step" : undefined}
                className={`eca-doc-tab${section === s.id ? " is-on" : ""}${bad.has(s.id) ? " has-error" : ""}`}
                onClick={() => setSection(s.id)}
              >
                <span className="eca-doc-tab-no">{i + 1}</span>
                <Icon size={16} />
                <span>{s.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="eca-doc-lang" role="radiogroup" aria-label="কোন ভাষার লেখা">
          <Languages size={15} />
          {(["bn", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={lang === l}
              className={lang === l ? "is-on" : ""}
              onClick={() => {
                clearAll(root.current);
                setLang(l);
              }}
            >
              {l === "bn" ? "বাংলা" : "English"}
              {l === "en" && missingEn > 0 && (
                <em title="বাংলা আছে কিন্তু English নেই">{missingEn}</em>
              )}
            </button>
          ))}
        </div>
      </div>

      <section className="eca-doc-card" aria-labelledby={`doc-${current.id}`}>
        <div className="eca-doc-card-head">
          <h4 id={`doc-${current.id}`}>{current.label}</h4>
          <p>
            {current.sub}
            {lang === "en" ? " · English-এ লেখা হচ্ছে" : ""}
          </p>
        </div>

        {current.id === "media" && (
          <div className="eca-doc-media">
            <div className="eca-doc-media-item">
              <strong>প্রোফাইল ছবি</strong>
              <small>৩:৪ মাপ, অন্তত ৯০০×১২০০px</small>
              {renderUpload({
                folder: "doctor-portraits",
                value: str(v["photo"]),
                onChange: (u) => set("photo", u),
              })}
              <div className="eca-doc-seg" role="radiogroup" aria-label="ছবির কোন অংশ দেখাবে">
                {(
                  [
                    ["center top", "মুখ"],
                    ["center center", "মাঝখান"],
                    ["center bottom", "নিচ"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={(str(v["profile_position"]) || "center top") === key}
                    className={(str(v["profile_position"]) || "center top") === key ? "is-on" : ""}
                    onClick={() => set("profile_position", key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="eca-doc-media-item">
              <strong>সনদের ছবি</strong>
              <small>মূল কাগজের মাপ যেমন আছে</small>
              {renderUpload({
                folder: "doctor-certificates",
                value: str(v["certification_image"]),
                onChange: (u) => set("certification_image", u),
              })}
            </div>
          </div>
        )}

        <div className="eca-doc-grid">
          {current.fields.map((f) => (
            <label key={`${f.key}-${lang}`} className={`eca-doc-field${f.wide ? " is-wide" : ""}`}>
              <span className="eca-doc-label">
                {lang === "en" && f.en ? (f.enLabel ?? f.label) : f.label}
                {f.key === "name" && lang === "bn" && <b aria-hidden="true">*</b>}
                {lang === "en" && !f.en && <small>সব ভাষায় একই</small>}
              </span>
              {control(f)}
              {f.hint && <span className="eca-doc-hint">{f.hint}</span>}
            </label>
          ))}
        </div>

        {current.id === "chamber" && (
          <div className="eca-doc-schedule">
            <AdminDoctorSchedule
              value={v["booking_schedule"]}
              onChange={(x) => set("booking_schedule", x)}
            />
          </div>
        )}
      </section>

      {onOpenPayments && (
        <button type="button" className="eca-doc-pay-link" onClick={onOpenPayments}>
          <CircleDollarSign size={18} />
          <span>
            <strong>ফি ও পেমেন্ট</strong>
            <small>
              ফ্রি না টাকা, কত টাকা, ফলো-আপ ও পেমেন্ট লিংক এখন আলাদা “ফি ও পেমেন্ট” ট্যাবে
            </small>
          </span>
          <ArrowRight size={16} />
        </button>
      )}

      <footer className={`eca-doc-save${dirty ? " is-dirty" : ""}`}>
        <span>
          {dirty
            ? `${changed.length.toLocaleString("bn-BD")}টি পরিবর্তন সেভ হয়নি`
            : "সব পরিবর্তন সেভ করা আছে"}
        </span>
        <div>
          <button type="button" className="eca-doc-btn is-ghost" onClick={back}>
            বাতিল
          </button>
          <button
            type="button"
            className="eca-doc-btn is-primary"
            disabled={saving}
            onClick={() => void save()}
          >
            {saving && <Loader2 size={15} className="animate-spin" />}
            {saving ? "সেভ হচ্ছে…" : isNew ? "ডাক্তার যোগ করুন" : "সেভ করুন"}
          </button>
        </div>
      </footer>
    </div>
  );
}
