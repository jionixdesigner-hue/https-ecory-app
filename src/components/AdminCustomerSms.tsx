import { uiClient } from "@/lib/presentation";
import { useQuery } from "@/lib/query";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { EdBlock, EdSwitch } from "@/components/AdminEditorShell";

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
  const on = settings.data?.sms_enabled ?? false;
  return (
    <div className="eca-doc-grid">
      <EdSwitch
        title="কাস্টমারকে SMS পাঠানো"
        text={
          settings.error
            ? "সেটিংস লোড হয়নি — একটু পরে আবার চেষ্টা করুন"
            : on
              ? "চালু — নিচের ৩টা SMS যাবে"
              : "বন্ধ — কোনো SMS যাবে না"
        }
        checked={on}
        onChange={async (next) => {
          if (!settings.data) return;
          const r = await uiClient
            .from("customer_communication_settings")
            .update({ sms_enabled: next })
            .eq("id", 1);
          if (r.error) return void toast.error(r.error.message);
          await qc.invalidateQueries({ queryKey: ["customer-sms-settings"] });
        }}
      />
      <EdBlock
        title="কখন SMS যায়"
        text="SMS অ্যাকাউন্টে ব্যালান্স থাকতে হবে; এখানে কোনো পাসওয়ার্ড লিখবেন না"
      >
        <ol className="eca-sms-kinds">
          <li>
            <b>১</b> অর্ডার করলে — অর্ডার কোড, মোট টাকা ও ট্র্যাক লিংক
          </li>
          <li>
            <b>২</b> ডাক্তার বুকিং করলে — অনুরোধ পেয়েছি
          </li>
          <li>
            <b>৩</b> বুকিংয়ের তারিখ-সময় ঠিক করলে — ডাক্তার, তারিখ, সময়, সিরিয়াল
          </li>
        </ol>
      </EdBlock>
      <EdBlock
        title="সাম্প্রতিক SMS"
        text="“গ্রহণ করেছে” মানে SMS কোম্পানি নিয়েছে; ফোনে পৌঁছানোর নিশ্চয়তা নয়"
        action={
          <button type="button" className="eca-ed-chip" onClick={() => void logs.refetch()}>
            আবার দেখুন
          </button>
        }
      >
        {logs.error && <p className="eca-ed-empty">ফলাফল লোড হয়নি।</p>}
        {!logs.error && !logs.data?.length && <p className="eca-ed-empty">এখনো কোনো SMS যায়নি।</p>}
        <ul className="eca-sms-log">
          {logs.data?.map((l) => (
            <li key={l.id}>
              <span className={`eca-sms-dot is-${l.status}`} aria-hidden="true" />
              <strong>{SMS_STATUS_BN[l.status] ?? l.status}</strong>
              <small>
                {new Date(l.created_at).toLocaleString("bn-BD", {
                  timeZone: "Asia/Dhaka",
                  hour12: true,
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </small>
              {l.error && <em>{l.error}</em>}
            </li>
          ))}
        </ul>
      </EdBlock>
    </div>
  );
}
