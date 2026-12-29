import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Loader2, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@/lib/query";
import { EmptyRow, Panel, Pill, type Tone } from "./AdminDataUi";

/** Staff roles, in the order they are shown. Keep in step with public.staff_can(). */
export type StaffRole = "admin" | "order_manager" | "content_editor" | "viewer";

export const STAFF_ROLES: { id: StaffRole; bn: string; en: string; tone: Tone; can: string }[] = [
  {
    id: "admin",
    bn: "অ্যাডমিন",
    en: "Admin",
    tone: "violet",
    can: "সব কিছু দেখা ও বদলানো, আর অন্যদের ইউজার যোগ বা বাদ দেওয়া",
  },
  {
    id: "order_manager",
    bn: "অর্ডার ম্যানেজার",
    en: "Order manager",
    tone: "blue",
    can: "অর্ডার, পেমেন্ট, গ্রাহকের অনুরোধ আর ডাক্তার বুকিং সামলানো; বাকি সব শুধু দেখা",
  },
  {
    id: "content_editor",
    bn: "কনটেন্ট এডিটর",
    en: "Content editor",
    tone: "green",
    can: "প্রোডাক্ট, ক্যাটাগরি, অফার, ব্যানার, প্রোমো, স্পিন, নোটিফিকেশন, ব্লগ, রিভিউ, ডাক্তার প্রোফাইল বদলানো; বাকি সব শুধু দেখা",
  },
  {
    id: "viewer",
    bn: "শুধু দেখতে পারবে",
    en: "View only",
    tone: "gray",
    can: "সব সেকশন দেখা, কিছুই বদলাতে পারবে না",
  },
];

const VIEW_ONLY = STAFF_ROLES[3]!;
export const roleInfo = (role: string | null | undefined) =>
  STAFF_ROLES.find((r) => r.id === role) ?? VIEW_ONLY;

type StaffRow = {
  user_id: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  role: StaffRole;
  added_at: string | null;
  added_by: string | null;
  last_sign_in_at: string | null;
  is_me: boolean;
};

const rpc = supabase as unknown as SupabaseClient;

const when = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("bn-BD", {
        timeZone: "Asia/Dhaka",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

/** Turns database error codes into plain Bangla. */
function explain(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (message.includes("USER_NOT_FOUND"))
    return "এই ইমেইল বা নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি। আগে উনাকে অ্যাপে বা app.ecorybd.com-এ একবার অ্যাকাউন্ট খুলতে বলুন।";
  if (message.includes("LAST_ADMIN"))
    return "এটাই একমাত্র অ্যাডমিন অ্যাকাউন্ট। আগে আরেকজনকে অ্যাডমিন করুন, তারপর এটা বদলান।";
  if (message.includes("ADMIN_REQUIRED")) return "শুধু অ্যাডমিন ইউজার যোগ বা বদলাতে পারেন।";
  if (message.includes("INVALID_ROLE")) return "রোলটা সঠিক নয়।";
  return message || "কাজটা হয়নি। আবার চেষ্টা করুন।";
}

export function AdminStaff() {
  const [identifier, setIdentifier] = useState("");
  const [role, setRole] = useState<StaffRole>("order_manager");
  const [busy, setBusy] = useState<string | null>(null);

  const q = useQuery({
    queryKey: ["admin-staff"],
    queryFn: async () => {
      const { data, error } = await rpc.rpc("admin_staff_list");
      if (error) throw new Error(error.message);
      return (data ?? []) as StaffRow[];
    },
    refetchOnWindowFocus: "always",
    gcTime: 0,
  });

  const setStaffRole = async (who: string, next: StaffRole, key: string) => {
    setBusy(key);
    try {
      const { error } = await rpc.rpc("admin_set_staff_role", { _identifier: who, _role: next });
      if (error) throw new Error(error.message);
      toast.success(`রোল সেট হয়েছে: ${roleInfo(next).bn}`);
      await q.refetch();
      return true;
    } catch (error) {
      toast.error(explain(error));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const add = async () => {
    const who = identifier.trim();
    if (!who) {
      toast.error("ইমেইল বা মোবাইল নম্বর লিখুন।");
      return;
    }
    if (await setStaffRole(who, role, "add")) setIdentifier("");
  };

  const remove = async (row: StaffRow) => {
    const label = row.name || row.email || row.phone || "এই ইউজার";
    if (
      !confirm(`${label}-এর অ্যাডমিন প্যানেলের অনুমতি বাদ দেবেন? উনার গ্রাহক অ্যাকাউন্ট থেকে যাবে।`)
    )
      return;
    setBusy(`rm:${row.user_id}`);
    try {
      const { error } = await rpc.rpc("admin_remove_staff", { _user_id: row.user_id });
      if (error) throw new Error(error.message);
      toast.success("অনুমতি বাদ দেওয়া হয়েছে।");
      await q.refetch();
    } catch (error) {
      toast.error(explain(error));
    } finally {
      setBusy(null);
    }
  };

  const rows = q.data ?? [];
  const field =
    "w-full rounded-xl border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";

  return (
    <section className="space-y-4">
      <Panel title="নতুন ইউজার যোগ করুন">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            যাকে যোগ করবেন, তাঁর আগে থেকে ইকোরি অ্যাপে বা app.ecorybd.com-এ অ্যাকাউন্ট থাকতে হবে।
            সেই অ্যাকাউন্টের ইমেইল বা মোবাইল নম্বর লিখুন। পরে উনি একই ইমেইল দিয়ে
            app.ecorybd.com/admin-এ লগইন করবেন।
          </p>
          <div className="grid gap-3 sm:grid-cols-[1fr_220px_auto]">
            <input
              className={field}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="ইমেইল বা 01XXXXXXXXX"
              aria-label="ইমেইল বা মোবাইল নম্বর"
              onKeyDown={(e) => {
                if (e.key === "Enter") void add();
              }}
            />
            <select
              className={field}
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              aria-label="রোল"
            >
              {STAFF_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.bn}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground disabled:opacity-60"
              disabled={busy === "add"}
              onClick={() => void add()}
            >
              {busy === "add" ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <UserPlus size={16} />
              )}
              যোগ করুন
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            <b>{roleInfo(role).bn}:</b> {roleInfo(role).can}
          </p>
        </div>
      </Panel>

      <Panel
        title={`অ্যাডমিন প্যানেলের ইউজার (${rows.length.toLocaleString("bn-BD")})`}
        action={
          <button
            type="button"
            className="rounded-full border px-4 py-1.5 text-sm font-semibold"
            disabled={q.isFetching}
            onClick={() => void q.refetch()}
          >
            রিফ্রেশ
          </button>
        }
      >
        {q.isLoading ? (
          <div className="p-6 text-center">
            <Loader2 className="mx-auto animate-spin" />
          </div>
        ) : q.error ? (
          <EmptyRow text={explain(q.error)} />
        ) : rows.length === 0 ? (
          <EmptyRow text="এখনো কোনো ইউজার নেই।" />
        ) : (
          <ul className="divide-y">
            {rows.map((row) => {
              const info = roleInfo(row.role);
              return (
                <li key={row.user_id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold">
                    {(row.name || row.email || "?").charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span className="truncate">
                        {row.name || row.email || row.phone || "নাম নেই"}
                      </span>
                      <Pill tone={info.tone}>{info.bn}</Pill>
                      {row.is_me && <Pill tone="amber">আপনি</Pill>}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[row.email, row.phone].filter(Boolean).join(" · ") || "—"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      যোগ হয়েছে: {when(row.added_at)}
                      {row.added_by ? ` (${row.added_by})` : ""} · শেষ লগইন:{" "}
                      {when(row.last_sign_in_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      className="rounded-xl border bg-card px-2 py-1.5 text-sm"
                      value={row.role}
                      disabled={busy !== null}
                      aria-label="রোল বদলান"
                      onChange={(e) =>
                        void setStaffRole(
                          row.user_id,
                          e.target.value as StaffRole,
                          `role:${row.user_id}`,
                        )
                      }
                    >
                      {STAFF_ROLES.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.bn}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="grid h-9 w-9 place-items-center rounded-full border text-destructive disabled:opacity-50"
                      disabled={busy !== null}
                      onClick={() => void remove(row)}
                      aria-label="অনুমতি বাদ দিন"
                      title="অনুমতি বাদ দিন"
                    >
                      {busy === `rm:${row.user_id}` ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title="কোন রোল কী করতে পারে">
        <ul className="space-y-2 text-sm">
          {STAFF_ROLES.map((r) => (
            <li key={r.id} className="flex gap-2">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-primary" />
              <span>
                <b>{r.bn}:</b> {r.can}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </section>
  );
}
