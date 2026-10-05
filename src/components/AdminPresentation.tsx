import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { uploadMedia } from "@/lib/admin-upload";
import {
  DEFAULT_UI,
  FONT_CONTROLS,
  UI_ICON_KEYS,
  safeOfferLink,
  uiClient,
  usePresentation,
  type UIConfig,
} from "@/lib/presentation";
const labels: Record<string, string> = {
  nav_home: "Navigation — Home",
  nav_cart: "Navigation — Cart",
  nav_products: "Navigation — All Products",
  nav_doctor: "Navigation — Doctor",
  nav_profile: "Navigation — Profile",
  contact_call: "Home — Call",
  contact_whatsapp: "Home — WhatsApp",
  contact_imo: "Home — IMO",
  social_facebook: "Facebook Logo",
  social_instagram: "Instagram Logo",
  social_tiktok: "TikTok Logo",
  social_youtube: "YouTube Logo",
  social_website: "Website Logo",
  header_cart: "Header Cart",
  header_menu: "Menu",
  header_back: "Back",
  product_share: "Share",
  empty_cart: "Empty Cart ছবি",
  empty_wishlist: "Empty Wishlist ছবি",
  payment_cod: "Cash on Delivery",
  payment_bkash: "bKash",
  payment_online: "Online Payment",
};
const SHORTCUTS = [
  ["offers", "সব অফার", "Offers"],
  ["doctor", "Navigation — ডাক্তার", "Doctor"],
  ["reviews", "রিভিউ", "Reviews"],
  ["certificates", "সার্টিফিকেশন", "Certificates"],
  ["tips", "হেলথ টিপস", "Health Tips"],
] as const;
export function AdminPresentation() {
  const q = usePresentation();
  const qc = useQueryClient();
  const [v, setV] = useState<UIConfig | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [filter, setFilter] = useState("");
  useEffect(() => {
    if (q.data && !dirty) setV(q.data);
  }, [q.data, dirty]);
  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  const set = (next: UIConfig) => {
    setV(next);
    setDirty(true);
  };
  const upload = async (key: string, file: File | undefined, shortcut = false) => {
    if (!file || !v) return;
    setBusy(key);
    try {
      if (!["image/png", "image/jpeg"].includes(file.type)) throw new Error("PNG বা JPG দিন");
      const { url } = await uploadMedia(file, "ui/" + key);
      if (shortcut)
        set({
          ...v,
          shortcuts: {
            ...v.shortcuts,
            [key]: { bn: v.shortcuts[key]?.bn || "", en: v.shortcuts[key]?.en || "", image: url },
          },
        });
      else set({ ...v, icons: { ...v.icons, [key]: url } });
      toast.success("আপলোড হয়েছে। পরিবর্তন সেভ করুন।");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy("");
    }
  };
  const save = async () => {
    if (!v) return;
    if (v.ticker_link && !safeOfferLink(v.ticker_link))
      return void toast.error("অফারের link /checkout?... অথবা https:// দিয়ে দিন");
    const imoLink=v.shortcuts["imo_link"]?.en;
    if (imoLink) { try { const u=new URL(imoLink); if(u.protocol!=="https:" || !(u.hostname === "imo.im" || u.hostname.endsWith(".imo.im"))) throw new Error(); } catch { return void toast.error("IMO-এর আসল https://...imo.im link দিন"); } }
    setBusy("save");
    const { error } = await uiClient.from("app_ui_settings").upsert({ ...v, id: 1 });
    setBusy("");
    if (error) return void toast.error(error.message);
    qc.setQueryData(["presentation"], v);
    setDirty(false);
    toast.success("UI সেটিংস সেভ হয়েছে");
  };
  if (q.isError)
    return (
      <p role="alert" className="rounded-xl border p-4">
        UI Settings.sql এখনও চালানো হয়নি বা সেটিংস লোড হয়নি।{" "}
        <button className="underline" onClick={() => void q.refetch()}>
          আবার দেখুন
        </button>
      </p>
    );
  if (!v) return <p>লোড হচ্ছে…</p>;
  const control = "mt-1 w-full rounded-lg border bg-white p-2 text-sm";
  return (
    <section className="space-y-5">
      <h2 className="text-lg font-semibold">অ্যাপের Button, Icon, Logo ও Font</h2>
      <p className="text-xs text-muted-foreground">
        Product, Banner, Category, Review, Certificate, Doctor ও Outlet-এর আসল ছবিগুলো তাদের নিজস্ব
        Admin section থেকেই বদলাবেন। এখানে interface-এর icon ও logo বদলাবেন। Icon-এর জন্য transparent PNG/SVG (1:1, 512×512px) দিন। একই icon সাধারণ অবস্থায় কালো, active/selected ও চাপ দেওয়ার সময় সাদা হবে; আলাদা দুই রঙের file লাগবে না। Background-সহ JPG বা পূর্ণ রঙিন circle নয়—শুধু icon shape দিন।
      </p>
      <div className="rounded-xl border bg-white p-4">
        <h3 className="mb-2 font-semibold">Home-এর চলমান অফার Link</h3>
        <p className="text-xs text-muted-foreground">
          অফারে চাপলে এই link খুলবে। যেমন /checkout?buy=PRODUCT_ID&amp;variant=VARIANT_ID
        </p>
        <input
          className={control}
          value={v.ticker_link}
          placeholder="/checkout?buy=..."
          onChange={(e) => set({ ...v, ticker_link: e.target.value })}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {SHORTCUTS.map(([key, bn, en]) => (
          <section key={key} className="rounded-xl border bg-white p-4">
            <h3 className="font-semibold">{bn}</h3>
            <label className="mt-2 block text-xs">
              বাংলা Text
              <input
                className={control}
                value={v.shortcuts[key]?.bn || ""}
                placeholder={bn}
                onChange={(e) =>
                  set({
                    ...v,
                    shortcuts: {
                      ...v.shortcuts,
                      [key]: {
                        bn: e.target.value,
                        en: v.shortcuts[key]?.en || "",
                        image: v.shortcuts[key]?.image || "",
                      },
                    },
                  })
                }
              />
            </label>
            <label className="mt-2 block text-xs">
              English Text
              <input
                className={control}
                value={v.shortcuts[key]?.en || ""}
                placeholder={en}
                onChange={(e) =>
                  set({
                    ...v,
                    shortcuts: {
                      ...v.shortcuts,
                      [key]: {
                        en: e.target.value,
                        bn: v.shortcuts[key]?.bn || "",
                        image: v.shortcuts[key]?.image || "",
                      },
                    },
                  })
                }
              />
            </label>
            {v.shortcuts[key]?.image && (
              <img src={v.shortcuts[key]?.image} alt="" className="my-3 h-16 w-16 object-contain" />
            )}
            <label className="mt-3 block text-xs">
              Button-এর ছবি (ঐচ্ছিক) — ১:১, ৫১২×৫১২px PNG
              <input
                type="file"
                accept="image/png,image/jpeg"
                disabled={!!busy}
                className={control}
                onChange={(e) => {
                  void upload(key, e.target.files?.[0], true);
                  e.target.value = "";
                }}
              />
            </label>
            <button
              className="mt-2 text-xs underline"
              onClick={() =>
                set({
                  ...v,
                  shortcuts: {
                    ...v.shortcuts,
                    [key]: {
                      bn: v.shortcuts[key]?.bn || "",
                      en: v.shortcuts[key]?.en || "",
                      image: "",
                    },
                  },
                })
              }
            >
              ছবি সরিয়ে Icon দেখান
            </button>
          </section>
        ))}
      </div>
      <section className="rounded-xl border bg-white p-4 space-y-3">
        <h3 className="font-semibold">Profile / About — প্রতিষ্ঠানের তথ্য</h3>
        {(["bn", "en"] as const).map(language => <label key={language} className="block text-sm">{language === "bn" ? "সম্পূর্ণ তথ্য (বাংলা)" : "Full company information (English)"}<textarea rows={7} className={control} value={v.shortcuts["about"]?.[language] || ""} placeholder="খালি রাখলে ecorybd.com-এর তথ্য দেখাবে" onChange={e => set({...v, shortcuts:{...v.shortcuts,about:{bn:v.shortcuts["about"]?.bn||"",en:v.shortcuts["about"]?.en||"",image:"",[language]:e.target.value}}})}/></label>)}
        <label className="block text-sm">IMO থেকে পাওয়া Contact / Global Call link<input className={control} value={v.shortcuts["imo_link"]?.en||""} placeholder="https://...imo.im/..." onChange={e=>set({...v,shortcuts:{...v.shortcuts,imo_link:{bn:"",en:e.target.value,image:""}}})}/></label>
        <p className="text-xs">শুধু নম্বর থেকে direct chat link বানানো হবে না। IMO-তে তৈরি আসল link দিলে Contact button সেটি খুলবে।</p>
      </section>
      <section className="rounded-xl border bg-white p-4">
        <h3 className="font-semibold">Font Size — সরাসরি Preview</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {FONT_CONTROLS.map((f) => (
            <label key={f.key} className="text-sm">
              {f.label}: {v.fonts[f.key] || f.value}px
              <input
                type="range"
                className="mt-2 w-full"
                min={f.min}
                max={f.max}
                value={v.fonts[f.key] || f.value}
                onChange={(e) =>
                  set({ ...v, fonts: { ...v.fonts, [f.key]: Number(e.target.value) } })
                }
              />
            </label>
          ))}
        </div>
        <div className="mt-5 space-y-3 rounded-xl border bg-[#F6F7F2] p-4 font-['Hind_Siliguri']">
          <h4 style={{ fontSize: v.fonts["title"] || 18 }}>ইকোরি • Ecory</h4>
          <p style={{ fontSize: v.fonts["product"] || 15 }}>
            মেথিমিক্স প্রিমিয়াম • Methi Mix Premium
          </p>
          <p style={{ fontSize: v.fonts["price"] || 20 }} className="font-semibold text-[#86BF3C]">
            ৳৫৯০ • ৳590
          </p>
          <p style={{ fontSize: v.fonts["detail"] || 15 }}>প্রাকৃতিক যত্ন, প্রতিদিনের স্বস্তি।</p>
          <button
            style={{ fontSize: v.fonts["button"] || 13 }}
            className="rounded-lg bg-primary px-4 py-2"
          >
            অর্ডার করুন • Order Now
          </button>
        </div>
      </section>
      <section className="rounded-xl border bg-white p-4">
        <h3 className="font-semibold">Icon / Social Logo Upload</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Home contact icon পুরো circle ভরবে। সাদা ফাঁকা অংশ ছাড়া square PNG/JPG দিলে ভালো দেখাবে।
          Navigation ও সাধারণ icon স্বাভাবিক অনুপাতে থাকবে।
        </p>
        <input
          className={control}
          placeholder="Icon খুঁজুন…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {UI_ICON_KEYS.filter((k) =>
            (labels[k] || k).toLowerCase().includes(filter.toLowerCase()),
          ).map((key) => (
            <div key={key} className="min-w-0 rounded-lg border p-3">
              <p className="break-words text-xs font-medium">
                {labels[key] || key.replace(/_/g, " ")}
              </p>
              <p className="mt-1 text-xs">১:১ • ৫১২×৫১২px PNG; contact logo-তে বাইরের ফাঁকা margin রাখবেন না।</p>
              {v.icons[key] && (
                <img src={v.icons[key]} alt="" className="my-2 h-12 w-12 object-contain" />
              )}
              <input
                aria-label={`${key} upload`}
                type="file"
                accept="image/png,image/jpeg"
                disabled={!!busy}
                className="mt-2 w-full text-[10px]"
                onChange={(e) => {
                  void upload(key, e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button
                className="mt-2 text-xs underline"
                onClick={() => set({ ...v, icons: { ...v.icons, [key]: "" } })}
              >
                Default Icon
              </button>
            </div>
          ))}
        </div>
      </section>
      <button
        className="rounded-xl bg-primary px-5 py-3 font-semibold disabled:opacity-50"
        disabled={!dirty || !!busy}
        onClick={() => void save()}
      >
        {busy === "save" ? "সেভ হচ্ছে…" : "UI পরিবর্তন সেভ করুন"}
      </button>
    </section>
  );
}

export function OfferLinkEditor() {
 const q=usePresentation();const qc=useQueryClient();const [link,setLink]=useState('');const [dirty,setDirty]=useState(false);const [busy,setBusy]=useState(false);
 useEffect(()=>{if(q.data&&!dirty)setLink(q.data.ticker_link||'');},[q.data,dirty]);
 return <div className="rounded-xl border p-3 sm:col-span-2"><label className="block text-sm font-semibold">চলমান অফারের Link<input className="mt-2 w-full rounded-lg border bg-white p-2 text-sm" value={link} placeholder="/checkout?buy=PRODUCT_ID&variant=VARIANT_ID" onChange={e=>{setLink(e.target.value);setDirty(true);}}/></label><p className="mt-1 text-xs text-muted-foreground">অফারের লেখায় চাপলে এই Link খুলবে।</p><button type="button" disabled={busy||!dirty||q.isError} className="mt-2 rounded-lg bg-primary px-3 py-2 text-xs disabled:opacity-50" onClick={async()=>{if(link&&!safeOfferLink(link))return void toast.error('সঠিক /checkout অথবা https:// link দিন');setBusy(true);const {error}=await uiClient.from('app_ui_settings').upsert({id:1,ticker_link:link});setBusy(false);if(error)return void toast.error(error.message);setDirty(false);void qc.invalidateQueries({queryKey:['presentation']});toast.success('অফারের link সেভ হয়েছে');}}>অফারের Link সেভ করুন</button></div>;
}
