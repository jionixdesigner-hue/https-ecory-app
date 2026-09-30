import { createFileRoute, Link } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { pick, useStore, useTable } from "@/lib/store";
import { Apple, Bone, HeartPulse, Leaf, Wind, Zap } from "lucide-react";

export const Route = createFileRoute("/tips")({
  validateSearch: (s: Record<string, unknown>) => ({ kind: s["kind"] === "article" ? ("article" as const) : undefined }),
  head: () => ({
    meta: [
      { title: "হেলথ টিপস ও আর্টিকেল — ইকোরি" },
      { name: "description", content: "প্রাকৃতিক উপায়ে সুস্থ থাকার টিপস ও আর্টিকেল।" },
      { property: "og:title", content: "হেলথ টিপস ও আর্টিকেল — ইকোরি" },
      { property: "og:description", content: "প্রাকৃতিক উপায়ে সুস্থ থাকার টিপস ও আর্টিকেল।" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Tips,
});

function Tips() {
  const { t, lang } = useStore();
  const { kind } = Route.useSearch();
  const tab = kind ?? "tip";
  const { data = [] } = useTable("posts");
  const list = data.filter((p) => p.kind === tab);
  const groups = [
    { icon: Apple, bn: "পেট ও হজম", en: "Digestion", textBn: "পর্যাপ্ত পানি পান করুন, আঁশযুক্ত খাবার রাখুন এবং ধীরে চিবিয়ে খান।", textEn: "Drink enough water, include fibre, and eat slowly." },
    { icon: Bone, bn: "ব্যথার যত্ন", en: "Pain care", textBn: "নিয়মিত হালকা স্ট্রেচিং করুন; স্থায়ী ব্যথায় চিকিৎসকের পরামর্শ নিন।", textEn: "Stretch gently; seek medical advice for persistent pain." },
    { icon: HeartPulse, bn: "হার্ট ও সুগার", en: "Heart & sugar", textBn: "লবণ ও অতিরিক্ত চিনি সীমিত রাখুন এবং নিয়মিত হাঁটুন।", textEn: "Limit salt and excess sugar, and walk regularly." },
    { icon: Wind, bn: "শ্বাসযত্ন", en: "Breathing care", textBn: "ধুলাবালি এড়িয়ে চলুন, ধূমপান থেকে দূরে থাকুন এবং ঘর বাতাস চলাচলযোগ্য রাখুন।", textEn: "Avoid dust and smoke, and keep rooms ventilated." },
    { icon: Zap, bn: "শক্তি ও ঘুম", en: "Energy & sleep", textBn: "নিয়মিত ঘুম, সুষম খাবার ও দৈনিক শরীরচর্চাকে অগ্রাধিকার দিন।", textEn: "Prioritise regular sleep, balanced meals, and daily movement." },
    { icon: Leaf, bn: "দৈনন্দিন পুষ্টি", en: "Daily nutrition", textBn: "বিভিন্ন রঙের শাকসবজি, ফল ও পরিমিত প্রোটিন বেছে নিন।", textEn: "Choose colourful vegetables, fruit, and adequate protein." },
  ];
  return (
    <Shell title={tab === "tip" ? t("healthTips") : t("articles")}>
      <div className="grid grid-cols-2 gap-2 rounded-full bg-card p-1 shadow-pill">
        <Link to="/tips" search={{ kind: undefined }} className={`rounded-full py-2 text-center text-sm font-semibold ${tab === "tip" ? "bg-primary text-primary-foreground" : ""}`}>{t("healthTips")}</Link>
        <Link to="/tips" search={{ kind: "article" }} className={`rounded-full py-2 text-center text-sm font-semibold ${tab === "article" ? "bg-primary text-primary-foreground" : ""}`}>{t("articles")}</Link>
      </div>
      <div className="mt-4 space-y-3">
        {tab === "tip" && groups.map((g) => <article key={g.bn} className="rounded-3xl bg-card p-4 shadow-pill"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-soft"><g.icon className="h-5 w-5 text-accent-foreground" /></span><h2 className="font-bold">{lang === "bn" ? g.bn : g.en}</h2></div><p className="mt-3 text-sm leading-7 text-muted-foreground">{lang === "bn" ? g.textBn : g.textEn}</p></article>)}
        {list.map((p) => (
          <article key={p.id} className="overflow-hidden rounded-3xl bg-card shadow-pill">
            {p.image && <img src={p.image} alt="" className="h-40 w-full object-cover" />}
            <div className="p-4">
              <h2 className="font-bold">{pick(p, "title", lang)}</h2>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{pick(p, "body", lang)}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">{t("disclaimer")}</p>
    </Shell>
  );
}
