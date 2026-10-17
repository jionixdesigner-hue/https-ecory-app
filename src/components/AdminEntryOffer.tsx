import { useEffect, useState } from "react";
import { uiClient } from "@/lib/presentation";
import { EMPTY_SPIN, spinTarget, type SpinConfig, type SpinPrize } from "@/lib/spin";
import { uploadMedia } from "@/lib/admin-upload";
import { toast } from "sonner";
export function AdminEntryOffer() {
  const [c, setC] = useState<SpinConfig>(EMPTY_SPIN),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false);
  useEffect(() => {
    void uiClient
      .from("spin_campaigns")
      .select("config")
      .eq("id", 1)
      .single()
      .then((r) => {
        if (r.error) {
          toast.error("Spin SQL আগে Run করুন: " + r.error.message);
          return;
        }
        setC({ ...EMPTY_SPIN, ...r.data.config });
        setLoaded(true);
      });
  }, []);
  const edit = (i: number, p: Partial<SpinPrize>) =>
    setC((v) => ({ ...v, prizes: v.prizes.map((x, j) => (i === j ? { ...x, ...p } : x)) }));
  async function upload(f: File, index?: number) {
    setBusy(true);
    try {
      const { url } = await uploadMedia(f, "spin");
      if (index == null) setC((v) => ({ ...v, logo: url }));
      else edit(index, { image: url });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (
      !c.campaign.trim() ||
      c.prizes.length < 2 ||
      c.prizes.length > 8 ||
      c.prizes.some(
        (p) =>
          !p.name_bn.trim() ||
          !spinTarget(p.link) ||
          p.weight <= 0 ||
          p.value < 0 ||
          p.minimum < 0 ||
          (p.kind === "percent" && p.value > 100),
      )
    )
      return void toast.error("২–৮টি পুরস্কার, নাম, সঠিক App link ও বৈধ পরিমাণ দিন");
    setBusy(true);
    try {
      const r = await uiClient
        .from("spin_campaigns")
        .update({ config: c })
        .eq("id", 1)
        .select("id");
      if (r.error || !r.data?.length) throw r.error || Error("সেভ হয়নি");
      await uiClient
        .from("app_ui_settings")
        .update({ entry_offer: { enabled: false } })
        .eq("id", 1);
      toast.success("Spin সেভ হয়েছে");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const input = "w-full rounded-lg border p-2 text-sm";
  return (
    <section className="mb-5 space-y-4 rounded-2xl border bg-white p-4">
      <h3 className="text-lg font-semibold">Spin & Win — App খোলার পুরস্কার</h3>
      <fieldset disabled={busy || !loaded} className="space-y-4">
        <label className="flex gap-2">
          <input
            type="checkbox"
            checked={c.enabled}
            onChange={(e) => setC({ ...c, enabled: e.target.checked })}
          />
          Spin চালু
        </label>
        <label className="block">
          Campaign ID
          <input
            className={input}
            value={c.campaign}
            onChange={(e) => setC({ ...c, campaign: e.target.value })}
          />
        </label>
        <p className="text-xs">
          এক অ্যাকাউন্টে প্রতি Campaign-এ একবার। নতুন আয়োজনের জন্য নতুন ID দিন। পুরস্কার ৭ দিন বৈধ।
        </p>
        {(["title_bn", "title_en", "subtitle_bn", "subtitle_en"] as const).map((k) => (
          <label className="block" key={k}>
            {
              {
                title_bn: "শিরোনাম বাংলা",
                title_en: "Title English",
                subtitle_bn: "বিস্তারিত বাংলা",
                subtitle_en: "Details English",
              }[k]
            }
            <input
              className={input}
              value={c[k] || ""}
              onChange={(e) => setC({ ...c, [k]: e.target.value })}
            />
          </label>
        ))}
        <label className="block">
          চাকার মাঝের Logo — 1:1, PNG 512×512
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              if (e.target.files?.[0]) void upload(e.target.files[0]);
            }}
          />
        </label>
        {c.logo && <img src={c.logo} alt="Logo" className="h-14 w-14 object-contain" />}
        {c.prizes.map((p, i) => (
          <div key={p.id} className="space-y-3 rounded-xl border bg-stone-50 p-3">
            <div className="flex items-center justify-between">
              <strong>পুরস্কার {i + 1}</strong>
              <button
                className="admin-delete-button"
                onClick={() => setC({ ...c, prizes: c.prizes.filter((_, j) => j !== i) })}
              >
                মুছুন
              </button>
            </div>
            {(["name_bn", "name_en", "details_bn", "details_en", "link"] as const).map((k) => (
              <label key={k} className="block text-sm">
                {
                  {
                    name_bn: "অফার নাম বাংলা",
                    name_en: "Offer name English",
                    details_bn: "শর্ত ও বিস্তারিত বাংলা",
                    details_en: "Terms English",
                    link: "App-এর Offer / Product / Checkout link",
                  }[k]
                }
                <input
                  className={input}
                  value={p[k]}
                  onChange={(e) => edit(i, { [k]: e.target.value })}
                />
              </label>
            ))}
            <label className="block text-sm">
              ছবি — 1:1 PNG, 800×800
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  if (e.target.files?.[0]) void upload(e.target.files[0], i);
                }}
              />
            </label>
            {p.image && <img src={p.image} alt="Prize" className="h-20 w-20 object-contain" />}
            <select
              className={input}
              value={p.kind}
              onChange={(e) => edit(i, { kind: e.target.value as SpinPrize["kind"] })}
            >
              <option value="offer">Offer product</option>
              <option value="gift">Gift / Combo offer</option>
              <option value="fixed">টাকা ছাড়</option>
              <option value="percent">শতকরা ছাড়</option>
              <option value="delivery">ডেলিভারি চার্জ ফ্রি</option>
            </select>
            <div className="grid grid-cols-3 gap-2">
              {(["value", "minimum", "weight"] as const).map((k) => (
                <label key={k} className="text-xs">
                  {
                    { value: "টাকা / শতাংশ", minimum: "ন্যূনতম কেনাকাটা", weight: "জেতার Weight" }[
                      k
                    ]
                  }
                  <input
                    className={input}
                    type="number"
                    min={k === "weight" ? 1 : 0}
                    max={k === "value" && p.kind === "percent" ? 100 : undefined}
                    value={p[k]}
                    onChange={(e) =>
                      edit(i, { [k]: Math.max(0, Math.floor(Number(e.target.value) || 0)) })
                    }
                  />
                </label>
              ))}
            </div>
            <p className="text-xs">
              Gift-এর জন্য আগে তৈরি Offer/Combo-এর link দিন; তার প্যাকেজেই উপহার অন্তর্ভুক্ত থাকতে
              হবে। টাকা/ডেলিভারি ছাড় Checkout-এ স্বয়ংক্রিয়ভাবে প্রযোজ্য; অন্য Promo একসঙ্গে নয়।
            </p>
          </div>
        ))}
        <div className="flex flex-wrap gap-3">
          <button
            disabled={c.prizes.length >= 8}
            className="admin-edit-button"
            onClick={() =>
              setC({
                ...c,
                prizes: [
                  ...c.prizes,
                  {
                    id: crypto.randomUUID(),
                    name_bn: "",
                    name_en: "",
                    details_bn: "",
                    details_en: "",
                    image: "",
                    link: "/products",
                    kind: "offer",
                    value: 0,
                    minimum: 0,
                    weight: 1,
                  },
                ],
              })
            }
          >
            পুরস্কার যোগ করুন
          </button>
          <button
            onClick={() => void save()}
            className="rounded-xl bg-primary px-5 py-3 text-white"
          >
            {busy ? "সেভ হচ্ছে…" : "Spin সেভ করুন"}
          </button>
        </div>
      </fieldset>
    </section>
  );
}
