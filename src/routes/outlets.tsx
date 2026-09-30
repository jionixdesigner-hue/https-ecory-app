import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Phone, Navigation } from "lucide-react";
import { Shell } from "@/components/Shell";
import { useStore } from "@/lib/store";
import photo from "@/assets/outlet-jashore.png.asset.json";

export const Route = createFileRoute("/outlets")({
  head: () => ({
    meta: [
      { title: "আউটলেট — ইকোরি" },
      { name: "description", content: "ইকোরি ফুড এন্ড কনজিউমার প্রোডাক্টস আউটলেট, নিউ মার্কেট বাসস্ট্যান্ড, যশোর।" },
      { property: "og:title", content: "আউটলেট — ইকোরি" },
      { property: "og:description", content: "যশোরে ইকোরি আউটলেটের ঠিকানা ও দিকনির্দেশনা।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Outlets,
});

const ADDRESS = "10/A, Sector-7, Below Hotel Al-Safa, New Market Bus Stand, Jessore";
import { OUTLET } from "@/lib/contacts";

function Outlets() {
  const { lang } = useStore();
  const bn = lang === "bn";
  return (
    <Shell title={bn ? "আমাদের আউটলেট" : "Our outlets"}>
      <article className="overflow-hidden rounded-[1.6rem] bg-card shadow-pill motion-card">
        <img src={photo.url} alt={bn ? "ইকোরি আউটলেট, যশোর" : "Ecory outlet, Jashore"} className="aspect-square w-full object-cover" />
        <div className="space-y-3 p-4">
          <h2 className="text-lg font-extrabold">{bn ? "ইকোরি — যশোর আউটলেট" : "Ecory — Jashore outlet"}</h2>
          <p className="flex gap-2 text-sm text-muted-foreground"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{bn ? "১০/এ, সেক্টর-৭, হোটেল আল-সাফার নিচে, নিউ মার্কেট বাসস্ট্যান্ড, যশোর" : ADDRESS}</p>
          <div className="grid grid-cols-2 gap-2">
            <a href={OUTLET.callHref} aria-label={OUTLET.callDisplay} className="flex items-center justify-center gap-2 rounded-full bg-secondary py-3 text-sm font-bold"><Phone className="h-4 w-4" />{bn ? "আউটলেটে কল করুন" : "Call outlet"}</a>
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Ecory " + ADDRESS)}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground"><Navigation className="h-4 w-4" />{bn ? "ম্যাপে দেখুন" : "Directions"}</a>
          </div>
        </div>
      </article>
    </Shell>
  );
}
