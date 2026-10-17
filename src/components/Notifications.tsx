import { Link } from "@tanstack/react-router";
import { notificationPath } from "@/lib/notification-links";
import { EditableIcon } from "@/lib/presentation";
import { useEffect, useState } from "react";
import { useQuery } from "@/lib/query";
import { Bell } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { registerPush } from "@/lib/push-notifications";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useStore } from "@/lib/store";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
export type Message = {
  id: string;
  title_bn: string;
  title_en: string;
  body_bn: string;
  body_en: string;
  kind: string;
  link: string;
  starts_at: string;
  expires_at: string | null;
  published: boolean;
};
const db = supabase as SupabaseClient;
export function NotificationBell() {
  const { lang } = useStore();
  const bn = lang === "bn";
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() =>
    typeof window !== "undefined" ? localStorage.getItem("ecory-notification-seen") || "" : "",
  );
  const [busy, setBusy] = useState(false);
  const q = useQuery({
    queryKey: ["notification-inbox"],
    queryFn: async () => {
      const { data, error } = await db
        .from("notification_messages")
        .select("*")
        .eq("published", true)
        .lte("starts_at", new Date().toISOString())
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
        .order("starts_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as Message[];
    },
    refetchInterval: 60000,
    refetchOnWindowFocus: true,
  });
  useEffect(() => {
    if (Capacitor.isNativePlatform() && localStorage.getItem("ecory-push-enabled") === "1")
      void registerPush().catch(() => {});
  }, []);
  const unread = (q.data ?? []).filter((m) => m.starts_at > seen).length;
  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) {
          const now = new Date().toISOString();
          setSeen(now);
          localStorage.setItem("ecory-notification-seen", now);
        }
      }}
    >
      <SheetTrigger asChild>
        <button
          aria-label={bn ? "নোটিফিকেশন" : "Notifications"}
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-card shadow-pill"
        >
          <EditableIcon name="icon_bell">
            <Bell className="h-5 w-5" />
          </EditableIcon>
          {!!unread && <span className="absolute right-0 top-0 h-2 w-2 rounded-full bg-primary" />}
        </button>
      </SheetTrigger>
      <SheetContent className="w-[92%] max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{bn ? "নোটিফিকেশন" : "Notifications"}</SheetTitle>
        </SheetHeader>
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await registerPush();
              toast.success(bn ? "নোটিফিকেশন চালু হয়েছে।" : "Notifications enabled");
            } catch (e) {
              toast.error(
                e instanceof Error
                  ? e.message
                  : bn
                    ? "Notification চালু হয়নি।"
                    : "Notifications could not be enabled",
              );
            } finally {
              setBusy(false);
            }
          }}
          className="mt-4 w-full rounded-full bg-primary px-3 py-3 text-sm font-bold text-primary-foreground disabled:opacity-60"
        >
          {bn ? "ফোনে নোটিফিকেশন চালু করুন" : "Enable phone notifications"}
        </button>
        {q.isLoading ? (
          <p className="mt-4">{bn ? "লোড হচ্ছে…" : "Loading…"}</p>
        ) : q.error ? (
          <p className="mt-4 text-sm text-muted-foreground">
            {bn ? "নোটিফিকেশন এখন পাওয়া যাচ্ছে না।" : "Notifications are unavailable."}
          </p>
        ) : !q.data?.length ? (
          <p className="mt-4 text-sm">{bn ? "এখনও নতুন নোটিফিকেশন নেই" : "No notifications yet"}</p>
        ) : (
          q.data.map((m) => (
            <article key={m.id} className="mt-3 rounded-2xl bg-secondary p-4">
              <h3 className="font-bold">{bn ? m.title_bn : m.title_en || m.title_bn}</h3>
              <p className="mt-1 whitespace-pre-line text-sm">
                {bn ? m.body_bn : m.body_en || m.body_bn}
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {new Date(m.starts_at).toLocaleString(bn ? "bn-BD" : "en-GB", {
                  timeZone: "Asia/Dhaka",
                })}
              </p>
              {notificationPath(m.link) && (
                <Link
                  to={notificationPath(m.link)!}
                  onClick={() => setOpen(false)}
                  className="mt-2 inline-block text-xs font-bold text-primary"
                >
                  {bn ? "বিস্তারিত দেখুন" : "View details"}
                </Link>
              )}
            </article>
          ))
        )}
      </SheetContent>
    </Sheet>
  );
}
