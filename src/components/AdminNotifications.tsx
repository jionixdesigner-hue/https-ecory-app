import { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@/lib/query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { notificationPath } from "@/lib/notification-links";
import type { Message } from "./Notifications";
import { AdminDateHint } from "@/components/AdminDateHint";
import { BellRing, HeartPulse, Megaphone, Send, Trash2 } from "lucide-react";
import { EdArea, EdField, EdInput, EdSeg, EdSwitch } from "@/components/AdminEditorShell";
import { flagFields } from "@/lib/field-validation";
import { usePersisted } from "@/lib/admin-persist";

const KIND_BN: Record<string, string> = { offer: "অফার", message: "মেসেজ", tip: "হেলথ টিপস" };
const LOG_STATUS_BN: Record<string, string> = {
  sent: "পাঠানো হয়েছে",
  delivered: "পৌঁছেছে",
  failed: "ব্যর্থ",
  error: "ব্যর্থ",
  skipped: "বাদ পড়েছে",
  queued: "লাইনে আছে",
  pending: "লাইনে আছে",
};
const db = supabase as SupabaseClient;
function localDate(value: string | null | undefined) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() + 6 * 3600000).toISOString().slice(0, 16);
}
type ScheduledMessage = Message & { schedule_mode?: "once" | "daily"; daily_time?: string | null };
const emptyForm = {
  schedule_mode: "once" as "once" | "daily",
  daily_time: "08:00",
  title_bn: "",
  title_en: "",
  body_bn: "",
  body_en: "",
  kind: "offer",
  link: "",
  starts_at: "",
  expires_at: "",
};
const input = "w-full rounded-xl border bg-card px-3 py-2 text-sm";
const slots = [
  ["morning", "সকাল", "07:30"],
  ["noon", "দুপুর", "13:30"],
  ["afternoon", "বিকাল", "16:30"],
  ["evening", "সন্ধ্যা", "19:00"],
  ["night", "রাত", "21:00"],
] as const;
export function AdminNotifications() {
  const qc = useQueryClient();
  const [tab, setTab] = usePersisted<"offer" | "tips">("notifications:tab", "offer");
  const [slot, setSlot] = usePersisted<(typeof slots)[number][0]>("notifications:slot", "morning");
  const settings = useQuery({
    queryKey: ["notification-settings"],
    queryFn: async () => {
      const { data, error } = await db
        .from("notification_settings")
        .select("*")
        .eq("id", 1)
        .single();
      if (error) throw error;
      return data as { daily_enabled: boolean };
    },
  });
  const current = slots.find(([k]) => k === slot)!;
  return (
    <div className="eca-page eca-doc eca-nt">
      <header className="eca-doc-top">
        <div className="eca-doc-avatar">
          <BellRing size={22} />
        </div>
        <div className="eca-doc-id">
          <h3>নোটিফিকেশন</h3>
          <p>অ্যাপ ইনস্টল করা ফোনে অফার, মেসেজ ও হেলথ টিপস পাঠান</p>
        </div>
        <EdSwitch
          title="সময়মতো নিজে থেকে পাঠানো"
          text={
            settings.error
              ? "সেটআপ বাকি"
              : settings.data?.daily_enabled
                ? "চালু আছে"
                : "বন্ধ — শুধু “এখনই পাঠান” কাজ করবে"
          }
          checked={settings.data?.daily_enabled ?? false}
          wide={false}
          onChange={async (on) => {
            const { error } = await db
              .from("notification_settings")
              .update({ daily_enabled: on })
              .eq("id", 1);
            if (error) toast.error(error.message);
            else void qc.invalidateQueries({ queryKey: ["notification-settings"] });
          }}
        />
      </header>
      <div className="eca-doc-bar">
        <nav className="eca-doc-tabs" aria-label="নোটিফিকেশনের ধরন">
          {(
            [
              ["offer", "অফার ও মেসেজ", Megaphone],
              ["tips", "হেলথ টিপস", HeartPulse],
            ] as const
          ).map(([key, label, Icon], i) => (
            <button
              key={key}
              type="button"
              aria-current={tab === key ? "step" : undefined}
              className={`eca-doc-tab${tab === key ? " is-on" : ""}`}
              onClick={() => setTab(key)}
            >
              <span className="eca-doc-tab-no">{(i + 1).toLocaleString("bn-BD")}</span>
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        {tab === "tips" && (
          <EdSeg
            label="টিপসের সময়"
            value={slot}
            options={slots.map(([k, l, t]) => [k, `${l} · ${t12(t)}`] as [string, string])}
            onChange={(k) => setSlot(k as typeof slot)}
          />
        )}
      </div>
      {tab === "offer" ? (
        <NotificationEditor key="offer" />
      ) : (
        <NotificationEditor key={slot} slot={current[0]} label={current[1]} time={current[2]} />
      )}
    </div>
  );
}
const t12 = (hm: string) => {
  const [h, m] = hm.split(":").map(Number);
  return `${((h! + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h! < 12 ? "AM" : "PM"}`;
};
function NotificationEditor({
  slot,
  label,
  time,
}: {
  slot?: string;
  label?: string;
  time?: string;
}) {
  const blank = () => {
    let starts_at = "";
    if (slot) {
      const date = localDate(new Date().toISOString()).slice(0, 10);
      let candidate = `${date}T${time}`;
      if (new Date(candidate + "+06:00").getTime() <= Date.now())
        candidate = `${localDate(new Date(Date.now() + 86400000).toISOString()).slice(0, 10)}T${time}`;
      starts_at = candidate;
    }
    return {
      ...emptyForm,
      kind: slot ? "tip" : "offer",
      starts_at,
      daily_time: time || "08:00",
      schedule_mode: slot ? ("daily" as const) : ("once" as const),
    };
  };
  const qc = useQueryClient();
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<ScheduledMessage | null>(null);
  const [deleting, setDeleting] = useState<ScheduledMessage | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const [lang, setLang] = useState<"bn" | "en">("bn");
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin-notifications"] });
    void qc.invalidateQueries({ queryKey: ["notification-inbox"] });
    void qc.invalidateQueries({ queryKey: ["notification-delivery-log"] });
  };
  const edit = (m: ScheduledMessage) => {
    setEditing(m);
    setF({
      schedule_mode: m.schedule_mode || "once",
      daily_time: m.daily_time?.slice(0, 5) || time || "08:00",
      title_bn: m.title_bn || "",
      title_en: m.title_en || "",
      body_bn: m.body_bn || "",
      body_en: m.body_en || "",
      kind: m.kind,
      link: m.link || "",
      starts_at: localDate(m.starts_at),
      expires_at: localDate(m.expires_at),
    });
    formRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
  };
  const remove = async () => {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      const { data, error } = await db
        .from("notification_messages")
        .delete()
        .eq("id", deleting.id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("মেসেজ মুছতে অনুমতি পাওয়া যায়নি।");
      if (editing?.id === deleting.id) {
        setEditing(null);
        setF(blank());
      }
      setDeleting(null);
      refresh();
      toast.success("মেসেজ মুছে ফেলা হয়েছে।");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "মুছতে পারেনি");
    } finally {
      setBusy(false);
    }
  };
  const q = useQuery({
    queryKey: ["admin-notifications", slot || "offer"],
    queryFn: async () => {
      let request = db.from("notification_messages").select("*");
      request = slot ? request.eq("kind", "tip").eq("tip_slot", slot) : request.neq("kind", "tip");
      const { data, error } = await request.order("starts_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data as (ScheduledMessage & { tip_slot?: string })[]).filter((m) =>
        slot ? m.kind === "tip" && m.tip_slot === slot : m.kind !== "tip",
      );
    },
  });
  const logs = useQuery({
    queryKey: ["notification-delivery-log"],
    queryFn: async () => {
      const { data, error } = await db
        .from("notification_delivery_log")
        .select("id,sent_at,status,error")
        .order("sent_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data as {
        id: string;
        sent_at: string;
        status: string;
        error: string;
      }[];
    },
    refetchInterval: 30000,
  });
  const save = async (sendNow = false) => {
    if (busy) return;
    const link = slot ? "" : f.link.trim() ? notificationPath(f.link) : "";
    const errors = {
      title_bn: !f.title_bn.trim() && "শিরোনাম লিখুন",
      body_bn: !f.body_bn.trim() && (slot ? "টিপসটা লিখুন" : "মেসেজটা লিখুন"),
      link: link === null && "ইকোরির প্রোডাক্ট বা অফার পাতার লিংক দিন",
      daily_time:
        f.schedule_mode === "daily" &&
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(f.daily_time) &&
        "সঠিক সময় দিন",
      starts_at:
        f.schedule_mode === "once" &&
        !sendNow &&
        !editing &&
        (!f.starts_at || new Date(f.starts_at + "+06:00").getTime() <= Date.now()) &&
        "সামনের কোনো তারিখ ও সময় দিন, অথবা “এখনই পাঠান” চাপুন",
    };
    if (Object.values(errors).some(Boolean)) {
      if (lang !== "bn" && (errors.title_bn || errors.body_bn)) setLang("bn");
      window.setTimeout(() => flagFields(errors, formRef.current), 30);
      return;
    }
    const start =
      f.schedule_mode === "daily"
        ? !sendNow && editing?.schedule_mode === "daily"
          ? editing.starts_at
          : new Date().toISOString()
        : !sendNow && f.starts_at
          ? new Date(f.starts_at + "+06:00").toISOString()
          : new Date().toISOString();
    const end = f.expires_at ? new Date(f.expires_at + "+06:00").toISOString() : null;
    if (end && end <= start) {
      toast.error("শেষের সময় শুরুর পরে হতে হবে");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ...f,
        daily_time: f.schedule_mode === "daily" ? f.daily_time : null,
        kind: slot ? "tip" : f.kind,
        tip_slot: slot || null,
        link,
        starts_at: start,
        expires_at: end,
        ...(sendNow ? { published: true } : {}),
        ...(!sendNow && f.schedule_mode === "once" ? { dispatched_at: null } : {}),
      };
      const result = editing
        ? await db.from("notification_messages").update(payload).eq("id", editing.id).select("id")
        : await db
            .from("notification_messages")
            .insert({ ...payload, published: true })
            .select("id");
      if (result.error) throw result.error;
      const savedId = result.data?.[0]?.id;
      if (!savedId) throw new Error("মেসেজ সেভ করার অনুমতি পাওয়া যায়নি।");
      setEditing({ ...editing, ...payload, id: savedId } as Message);
      let delivered = false;
      if (sendNow) {
        const { data, error } = await supabase.functions.invoke("daily-notifications", {
          body: { message_id: savedId },
        });
        if (error || data?.error || data?.message_id !== savedId) {
          toast.error(
            "মেসেজ সেভ হয়েছে, কিন্তু push পাঠানো যায়নি। Edge Function update ও delivery logs দেখুন।",
          );
        } else {
          delivered =
            f.schedule_mode === "once" && Number(data?.sent) > 0 && Number(data?.failed) === 0;
          toast.success(
            `মেসেজ সেভ হয়েছে। পাঠানো: ${data?.sent ?? 0}; ব্যর্থ: ${data?.failed ?? 0}; ${data?.reason ?? ""}`,
          );
          void qc.invalidateQueries({
            queryKey: ["notification-delivery-log"],
          });
        }
      } else
        toast.success(
          f.schedule_mode === "daily"
            ? "প্রতিদিনের সময়সূচি সেভ হয়েছে। স্বয়ংক্রিয়ভাবে সময়মতো পাঠানো চালু রাখুন।"
            : editing
              ? "মেসেজের পরিবর্তন সেভ হয়েছে।"
              : "মেসেজ সেভ হয়েছে। লেখা এখানে থাকবে; এখনই পাঠান চাপলে পাঠাবে।",
        );
      if (delivered) {
        setF(blank());
        setEditing(null);
      }
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সেভ হয়নি");
    } finally {
      setBusy(false);
    }
  };
  const L = (k: "title" | "body") => `${k}_${lang}` as const;
  const msgs = q.data ?? [];
  return (
    <div ref={formRef} className="eca-ed-layout eca-nt-layout">
      <section className="eca-doc-card">
        <div className="eca-doc-card-head eca-nt-head">
          <span>
            <h4>
              {editing ? "মেসেজ বদলাচ্ছেন" : label ? `${label}ের হেলথ টিপস` : "নতুন অফার বা মেসেজ"}
            </h4>
            <p>
              {editing
                ? "সেভ করলে পরের বার নতুন লেখা যাবে; আজ পাঠানো ফোনে আবার যাবে না"
                : "লিখুন, সময় ঠিক করুন, তারপর সেভ বা এখনই পাঠান"}
            </p>
          </span>
          <div className="eca-doc-lang" role="radiogroup" aria-label="কোন ভাষার লেখা">
            {(["bn", "en"] as const).map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={lang === l}
                className={lang === l ? "is-on" : ""}
                onClick={() => setLang(l)}
              >
                {l === "bn" ? "বাংলা" : "English"}
                {l === "en" && !!f.title_bn.trim() && !f.title_en.trim() && <em>!</em>}
              </button>
            ))}
          </div>
        </div>
        <div className="eca-doc-grid">
          {!slot && (
            <EdField label="ধরন" wide={false}>
              <EdSeg
                label="ধরন"
                value={f.kind}
                options={[
                  ["offer", "অফার"],
                  ["message", "সাধারণ মেসেজ"],
                ]}
                onChange={(k) => setF({ ...f, kind: k })}
              />
            </EdField>
          )}
          <EdField label="কখন পাঠাবেন" wide={!!slot}>
            <EdSeg
              label="পাঠানোর নিয়ম"
              value={f.schedule_mode}
              options={[
                ["once", "একবার"],
                ["daily", "প্রতিদিন"],
              ]}
              onChange={(k) => setF({ ...f, schedule_mode: k as "once" | "daily" })}
            />
          </EdField>
          <EdField
            key={`t-${lang}`}
            label={lang === "bn" ? "শিরোনাম" : "Title (English)"}
            required={lang === "bn"}
            wide
          >
            <EdInput
              check={L("title")}
              data-admin-translation-field={L("title")}
              maxLength={200}
              value={f[L("title")]}
              placeholder={lang === "bn" ? "যেমন: আজ ২০% ছাড়!" : ""}
              onChange={(s) => setF({ ...f, [L("title")]: s })}
            />
          </EdField>
          <EdField
            key={`b-${lang}`}
            label={
              lang === "bn"
                ? slot
                  ? "হেলথ টিপস"
                  : "মেসেজ"
                : slot
                  ? "Health tip (English)"
                  : "Message (English)"
            }
            required={lang === "bn"}
            wide
            hint={`${f[L("body")].length.toLocaleString("bn-BD")}/১৫০০ · ফোনে প্রথম ~১৮০ অক্ষর দেখায়`}
          >
            <EdArea
              check={L("body")}
              data-admin-translation-field={L("body")}
              maxLength={1500}
              value={f[L("body")]}
              placeholder={
                lang === "bn"
                  ? slot
                    ? "সহজ ভাষায় আজকের টিপস লিখুন…"
                    : "অফার বা মেসেজটা লিখুন…"
                  : ""
              }
              onChange={(s) => setF({ ...f, [L("body")]: s })}
            />
          </EdField>
          {!slot && (
            <EdField label="চাপলে কোন পাতা খুলবে" wide hint="ঐচ্ছিক — প্রোডাক্ট বা অফার পাতার লিংক">
              <EdInput
                check="link"
                maxLength={2048}
                value={f.link}
                placeholder="https://app.ecorybd.com/offers?offer=…"
                onChange={(s) => setF({ ...f, link: s })}
              />
            </EdField>
          )}
          {f.schedule_mode === "daily" ? (
            <EdField label="প্রতিদিন কখন (বাংলাদেশ সময়)">
              <EdInput
                check="daily_time"
                type="time"
                value={f.daily_time}
                onChange={(s) => setF({ ...f, daily_time: s })}
              />
            </EdField>
          ) : (
            <EdField label="পাঠানোর তারিখ ও সময়" hint={<AdminDateHint value={f.starts_at} />}>
              <EdInput
                check="starts_at"
                type="datetime-local"
                value={f.starts_at}
                onChange={(s) => setF({ ...f, starts_at: s })}
              />
            </EdField>
          )}
          <EdField label="কখন বন্ধ হবে" note="ঐচ্ছিক" hint={<AdminDateHint value={f.expires_at} />}>
            <EdInput
              check="expires_at"
              type="datetime-local"
              value={f.expires_at}
              onChange={(s) => setF({ ...f, expires_at: s })}
            />
          </EdField>
        </div>
        <footer className="eca-pay-foot eca-nt-foot">
          {editing && (
            <button
              type="button"
              className="eca-doc-btn is-ghost"
              disabled={busy}
              onClick={() => {
                setEditing(null);
                setF(blank());
              }}
            >
              নতুন লিখুন
            </button>
          )}
          <button
            type="button"
            className="eca-doc-btn is-ghost eca-nt-now"
            disabled={busy}
            onClick={() => {
              // Sends straight to every customer's phone, so make it a deliberate choice.
              if (
                !window.confirm(
                  "এই মেসেজ এখনই সব কাস্টমারের ফোনে নোটিফিকেশন হিসেবে চলে যাবে। পাঠানোর পর ফেরানো যাবে না।\n\nএখনই পাঠাবেন?",
                )
              )
                return;
              void save(true);
            }}
          >
            <Send size={14} /> এখনই পাঠান
          </button>
          <button
            type="button"
            className="eca-doc-btn is-primary"
            disabled={busy}
            onClick={() => void save()}
          >
            {busy ? "অপেক্ষা করুন…" : editing ? "পরিবর্তন সেভ করুন" : "সেভ করে সময়মতো পাঠান"}
          </button>
        </footer>
      </section>

      <aside className="eca-ed-aside eca-nt-side">
        <p className="eca-ed-aside-title">ফোনে যেমন দেখাবে</p>
        <div className="eca-nt-phone">
          <div className="eca-nt-push">
            <span className="eca-nt-app">ইকোরি · এখন</span>
            <strong>{f[L("title")] || f.title_bn || "শিরোনাম"}</strong>
            <p>{(f[L("body")] || f.body_bn || "মেসেজ এখানে দেখাবে").slice(0, 180)}</p>
          </div>
        </div>
        <div className="eca-nt-list-head">
          <strong>{slot ? "এই সময়ের টিপস" : "আগের মেসেজ"}</strong>
          <small>{msgs.length.toLocaleString("bn-BD")}টা</small>
        </div>
        {q.error ? (
          <p className="eca-ed-empty">মেসেজ লোড হয়নি।</p>
        ) : !msgs.length ? (
          <p className="eca-ed-empty">এখনো কিছু নেই।</p>
        ) : (
          <ul className="eca-nt-list">
            {msgs.map((m) => (
              <li key={m.id} className={editing?.id === m.id ? "is-editing" : undefined}>
                <button
                  type="button"
                  className="eca-nt-item"
                  disabled={busy}
                  onClick={() => edit(m)}
                >
                  <strong>{m.title_bn}</strong>
                  <small>
                    {m.schedule_mode === "daily"
                      ? `প্রতিদিন ${t12(m.daily_time?.slice(0, 5) || "08:00")}`
                      : `${KIND_BN[m.kind] ?? m.kind} · ${new Date(m.starts_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", hour12: true, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`}
                  </small>
                </button>
                <span className="eca-nt-actions">
                  <button
                    type="button"
                    className={`eca-nt-state${m.published ? " is-on" : ""}`}
                    title={m.published ? "বন্ধ করুন" : "চালু করুন"}
                    onClick={async () => {
                      const { error } = await db
                        .from("notification_messages")
                        .update({ published: !m.published })
                        .eq("id", m.id);
                      if (error) toast.error(error.message);
                      else void qc.invalidateQueries({ queryKey: ["admin-notifications"] });
                    }}
                  >
                    {m.published ? "চালু" : "বন্ধ"}
                  </button>
                  <button
                    type="button"
                    className="eca-nt-del"
                    aria-label="মুছুন"
                    disabled={busy}
                    onClick={() => setDeleting(m)}
                  >
                    <Trash2 size={14} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <details className="eca-nt-log">
          <summary>পাঠানোর ফলাফল</summary>
          <div className="eca-nt-log-tools">
            <button type="button" className="eca-ed-chip" onClick={() => void logs.refetch()}>
              আবার দেখুন
            </button>
            <button
              type="button"
              className="eca-ed-chip"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const { data, error } = await supabase.functions.invoke("daily-notifications", {
                    body: {},
                  });
                  if (error || data?.error) throw error || new Error(data.error);
                  void qc.invalidateQueries({ queryKey: ["notification-delivery-log"] });
                  toast.success(
                    `পাঠানো: ${data.sent ?? 0}; ব্যর্থ: ${data.failed ?? 0}; ${data.reason ?? ""}`,
                  );
                } catch {
                  toast.error("Push পাঠানো যায়নি। Firebase/Edge Function সেটআপ ও logs দেখুন।");
                } finally {
                  setBusy(false);
                }
              }}
            >
              পরের নির্ধারিতটা পাঠান
            </button>
          </div>
          {logs.data?.length ? (
            logs.data.map((l) => (
              <p key={l.id}>
                {new Date(l.sent_at).toLocaleString("bn-BD", {
                  timeZone: "Asia/Dhaka",
                  hour12: true,
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                })}{" "}
                · {LOG_STATUS_BN[l.status] ?? l.status} {l.error}
              </p>
            ))
          ) : (
            <p>এখনও কোনো রেকর্ড নেই।</p>
          )}
        </details>
      </aside>

      {deleting && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-notification-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
        >
          <div className="eca-nt-dialog">
            <h3 id="delete-notification-title">মেসেজ মুছে ফেলবেন?</h3>
            <p className="eca-nt-dialog-title">{deleting.title_bn}</p>
            <p>অ্যাপের তালিকা থেকে সরবে। ফোনে আগে পাঠানো নোটিফিকেশন ফেরত নেওয়া যাবে না।</p>
            <div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setDeleting(null)}
                className="eca-doc-btn is-ghost"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={remove}
                className="eca-doc-btn is-danger"
              >
                {busy ? "মুছছে…" : "মুছে ফেলুন"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
