import { createFileRoute, Link } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { pick, useStore, useTable } from "@/lib/store";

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
  return (
    <Shell title={tab === "tip" ? t("healthTips") : t("articles")}>
      <div className="grid grid-cols-2 gap-2 rounded-full bg-card p-1 shadow-pill">
        <Link to="/tips" search={{ kind: undefined }} className={`rounded-full py-2 text-center text-sm font-semibold ${tab === "tip" ? "bg-primary text-primary-foreground" : ""}`}>{t("healthTips")}</Link>
        <Link to="/tips" search={{ kind: "article" }} className={`rounded-full py-2 text-center text-sm font-semibold ${tab === "article" ? "bg-primary text-primary-foreground" : ""}`}>{t("articles")}</Link>
      </div>
      <div className="mt-4 space-y-3">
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
