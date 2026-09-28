import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, ArrowUpRight, Sparkles, Heart, Camera, Stethoscope, BadgeCheck, BookOpen } from "lucide-react";
import { Shell } from "@/components/Shell";
import { BDT, CATEGORIES, pick, useProducts, useSettings, useStore } from "@/lib/store";
import natural from "@/assets/cat-vegan.png.asset.json";
import energy from "@/assets/cat-bolt.png.asset.json";
import lungs from "@/assets/cat-lungs.png.asset.json";
import heart from "@/assets/cat-heart-problem.png.asset.json";
import joint from "@/assets/cat-arthritis.png.asset.json";
import stomach from "@/assets/cat-stomach.png.asset.json";

const ICONS: Record<string, string> = { natural: natural.url, energy: energy.url, lungs: lungs.url, heart: heart.url, joint: joint.url, stomach: stomach.url };

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ইকোরি — ন্যাচারাল সাপ্লিমেন্ট স্টোর" },
      { name: "description", content: "খাঁটি ও প্রাকৃতিক সাপ্লিমেন্ট, মধু, হারবাল টি — সারা বাংলাদেশে হোম ডেলিভারি।" },
      { property: "og:title", content: "ইকোরি — ন্যাচারাল সাপ্লিমেন্ট স্টোর" },
      { property: "og:description", content: "খাঁটি ও প্রাকৃতিক সাপ্লিমেন্ট, মধু, হারবাল টি — সারা বাংলাদেশে হোম ডেলিভারি।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const { t, lang } = useStore();
  const { data: products = [] } = useProducts();
  const { data: s } = useSettings();
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const list = products.filter(
    (p) => (!cat || p.category === cat) && (!q || `${p.name_bn} ${p.name_en}`.toLowerCase().includes(q.toLowerCase())),
  );
  const first = products[0];

  const links = [
    { to: "/tips", icon: Heart, title: t("healthTips"), sub: t("healthTipsSub") },
    { to: "/reviews", icon: Camera, title: t("reviews"), sub: t("reviewsSub") },
    { to: "/doctor", icon: Stethoscope, title: t("doctor"), sub: t("doctorSub") },
    { to: "/certifications", icon: BadgeCheck, title: t("certs"), sub: t("certsSub") },
  ] as const;

  return (
    <Shell>
      <div className="flex items-center gap-2 rounded-full bg-card py-3 pl-5 pr-3 shadow-pill">
        <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
      </div>

      <section className="relative mt-5 min-h-44 overflow-hidden rounded-3xl bg-banner p-5">
        <div className="relative z-10 max-w-[58%]">
          <span className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-[11px] font-medium text-background">
            <Sparkles className="h-3 w-3" /> {s ? pick(s, "banner_sub", lang) : ""}
          </span>
          <h2 className="mt-3 text-xl font-extrabold leading-snug text-primary-foreground">{s ? pick(s, "banner_title", lang) : ""}</h2>
          {first && (
            <Link to="/product/$id" params={{ id: first.id }} className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-background">
              {t("buy")} <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>
        {s?.banner_image && (
          <img src={s.banner_image} alt="" className="absolute -bottom-2 -right-3 h-40 w-40 rotate-6 rounded-2xl bg-card object-cover shadow-soft" />
        )}
      </section>

      <div className="mt-6 flex items-center justify-between">
        <h3 className="text-base font-bold">{t("categories")}</h3>
        <button onClick={() => setCat(null)} className="text-sm font-medium text-muted-foreground">{t("seeAll")}</button>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {CATEGORIES.map((c) => {
          const active = cat === c.key;
          return (
            <button
              key={c.key}
              onClick={() => setCat(active ? null : c.key)}
              className={`flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl p-3 shadow-pill transition ${active ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${active ? "bg-card" : "bg-primary-soft"}`}>
                <img src={ICONS[c.key]} alt="" className="h-7 w-7 object-contain" />
              </span>
              <span className="text-xs font-semibold">{c[lang]}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {links.map((l) => (
          <Link key={l.to} to={l.to} className="flex items-center gap-2.5 rounded-3xl bg-card p-3 shadow-pill">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary">
              <l.icon className="h-5 w-5 text-primary-foreground" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{l.title}</span>
              <span className="block truncate text-[11px] text-muted-foreground">{l.sub}</span>
            </span>
          </Link>
        ))}
      </div>
      <Link to="/tips" search={{ kind: "article" }} className="mt-2.5 flex items-center justify-between rounded-3xl bg-card p-3 shadow-pill">
        <span className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-soft"><BookOpen className="h-5 w-5 text-accent-foreground" /></span>
          <span className="text-sm font-bold">{t("articles")}</span>
        </span>
        <ArrowUpRight className="h-5 w-5 text-primary" />
      </Link>

      <h3 className="mt-6 text-base font-bold">{t("products")}</h3>
      <div className="mt-3 grid grid-cols-2 gap-3.5">
        {list.map((p) => (
          <Link key={p.id} to="/product/$id" params={{ id: p.id }} className="overflow-hidden rounded-3xl bg-card shadow-pill">
            <div className="h-40 bg-muted">
              <img src={p.image} alt={p.name_bn} loading="lazy" className="h-full w-full object-cover" />
            </div>
            <div className="p-3.5">
              <p className="line-clamp-2 min-h-[2.6rem] text-sm font-semibold leading-snug">{pick(p, "name", lang)}</p>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-sm font-bold">{BDT(p.price)}</span>
                {p.old_price && <span className="text-xs text-muted-foreground line-through">{BDT(p.old_price)}</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
