import { useEffect, useState } from "react";
import { usePresentation, uiClient } from "@/lib/presentation";
import { useQueryClient } from "@tanstack/react-query";
import { useOffers } from "@/lib/offers";
import { toast } from "sonner";
export function AdminEntryOffer() {
  const { data } = usePresentation();
  const { data: offers = [] } = useOffers();
  const qc = useQueryClient();
  const [enabled, setEnabled] = useState(false),
    [id, setId] = useState("");
  useEffect(() => {
    const c = (data as unknown as { entry_offer?: { enabled: boolean; offer_id: string } })
      ?.entry_offer;
    setEnabled(!!c?.enabled);
    setId(c?.offer_id || "");
  }, [data]);
  return (
    <section className="mb-5 space-y-3 rounded-xl border bg-white p-4">
      <h3 className="font-semibold">App খোলার Offer popup</h3>
      <label className="flex gap-2">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        চালু রাখুন
      </label>
      <select
        aria-label="Popup offer"
        value={id}
        onChange={(e) => setId(e.target.value)}
        className="w-full rounded-lg border p-2"
      >
        <option value="">Offer নির্বাচন</option>
        {offers.map((o) => (
          <option key={o.id} value={o.id}>
            {o.title_bn}
          </option>
        ))}
      </select>
      <p className="text-xs">
        প্রতি app/browser session-এ একবার। সেভ করলে নতুন popup version পরের Home visit-এ দেখা যাবে।
        বন্ধ/মুছে দেওয়া offer দেখাবে না।
      </p>
      <button
        onClick={async () => {
          if (enabled && !id) return void toast.error("Offer নির্বাচন করুন");
          const r = await uiClient
            .from("app_ui_settings")
            .update({ entry_offer: { enabled, offer_id: id, version: crypto.randomUUID() } })
            .eq("id", 1)
            .select("id");
          if (r.error || !r.data?.length) return void toast.error(r.error?.message || "সেভ হয়নি");
          await qc.invalidateQueries({ queryKey: ["presentation"] });
          toast.success("Popup সেভ হয়েছে");
        }}
        className="rounded-lg bg-primary px-4 py-2 text-white"
      >
        Popup সেভ করুন
      </button>
    </section>
  );
}
