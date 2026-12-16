import { uiClient } from "@/lib/presentation";
import { useQuery } from "@/lib/query";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const SMS_STATUS_BN: Record<string, string> = {
  accepted: "গ্রহণ করেছে",
  sent: "পাঠানো হয়েছে",
  delivered: "পৌঁছেছে",
  failed: "ব্যর্থ",
  queued: "লাইনে আছে",
  skipped: "বাদ পড়েছে",
};
export function AdminCustomerSms() {
  const qc = useQueryClient();
  const settings = useQuery({
    queryKey: ["customer-sms-settings"],
    queryFn: async () => {
      const r = await uiClient
        .from("customer_communication_settings")
        .select("sms_enabled")
        .eq("id", 1)
        .single();
      if (r.error) throw r.error;
      return r.data as { sms_enabled: boolean };
    },
  });
  const logs = useQuery({
    queryKey: ["customer-sms-log"],
    queryFn: async () => {
      const r = await uiClient
        .from("customer_sms_admin_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);
      if (r.error) throw r.error;
      return r.data as { id: string; status: string; error: string; created_at: string }[];
    },
    refetchInterval: 30000,
  });
  return (
    <section className="mb-6 space-y-3 rounded-xl border bg-white p-4">
      <h3 className="font-semibold">অর্ডার ও অ্যাপয়েন্টমেন্টের SMS</h3>
      <p className="text-sm">
        চালু করলে অর্ডার ও অ্যাপয়েন্টমেন্টের খবর কাস্টমার SMS-এ পাবেন। SMS অ্যাকাউন্টে ব্যালান্স ও
        অনুমোদিত নাম (Ecory) থাকতে হবে। সংযোগ ডেভেলপার ঠিক করে দেন; এখানে কোনো পাসওয়ার্ড লিখবেন না।
      </p>
      {settings.error && <p>SMS সেটিংস লোড হয়নি। একটু পরে আবার চেষ্টা করুন; বারবার হলে ডেভেলপারকে জানান।</p>}
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          disabled={!settings.data}
          checked={settings.data?.sms_enabled || false}
          onChange={async (e) => {
            const r = await uiClient
              .from("customer_communication_settings")
              .update({ sms_enabled: e.target.checked })
              .eq("id", 1);
            if (r.error) return void toast.error(r.error.message);
            await qc.invalidateQueries({ queryKey: ["customer-sms-settings"] });
          }}
        />
        কাস্টমারকে SMS পাঠানো চালু
      </label>
      <button onClick={() => void logs.refetch()} className="rounded-lg border px-3 py-2 text-sm">
        SMS-এর ফলাফল আবার দেখুন
      </button>
      {logs.error && <p>SMS-এর ফলাফল লোড হয়নি। একটু পরে আবার চেষ্টা করুন; বারবার হলে ডেভেলপারকে জানান।</p>}
      {logs.data?.map((l) => (
        <p key={l.id} className="text-xs">
          {new Date(l.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", hour12: true })}{" "}
          · {SMS_STATUS_BN[l.status] ?? l.status} {l.error}
        </p>
      ))}
      <p className="text-xs">"গ্রহণ করেছে" মানে SMS কোম্পানি মেসেজটা নিয়েছে; ফোনে পৌঁছানোর নিশ্চয়তা নয়।</p>
    </section>
  );
}
