import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { useStore, useTable } from "@/lib/store";

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "কাস্টমার রিভিউ — ইকোরি" },
      { name: "description", content: "ইকোরির গ্রাহকদের আসল ছবি ও ভিডিও রিভিউ।" },
      { property: "og:title", content: "কাস্টমার রিভিউ — ইকোরি" },
      { property: "og:description", content: "ইকোরির গ্রাহকদের আসল ছবি ও ভিডিও রিভিউ।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Reviews,
});

function embed(url: string) {
  const yt = url.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  if (url.includes("facebook.com")) return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}`;
  return null;
}

function Reviews() {
  const { t } = useStore();
  const { data = [] } = useTable("reviews");
  return (
    <Shell title={t("reviews")}>
      {data.length === 0 && <p className="py-16 text-center text-muted-foreground">—</p>}
      <div className="grid grid-cols-2 gap-3">
        {data.map((r) => {
          const e = r.media_type === "video" ? embed(r.media_url) : null;
          return (
            <div key={r.id} className={`overflow-hidden rounded-3xl bg-card shadow-pill ${r.media_type === "video" ? "col-span-2" : ""}`}>
              {r.media_type === "video" ? (
                e ? <iframe src={e} title={r.name} className="aspect-video w-full" allowFullScreen /> : <video src={r.media_url} controls className="aspect-video w-full bg-ink" />
              ) : (
                <img src={r.media_url} alt={r.name} loading="lazy" className="aspect-square w-full object-cover" />
              )}
              {(r.name || r.text_bn) && (
                <div className="p-3">
                  {r.name && <p className="text-sm font-bold">{r.name}</p>}
                  {r.text_bn && <p className="text-xs text-muted-foreground">{r.text_bn}</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Shell>
  );
}
