import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { X, ArrowUpRight } from "lucide-react";
import { useOffers } from "@/lib/offers";
import { usePresentation } from "@/lib/presentation";
import { useStore, BDT } from "@/lib/store";
export function EntryOffer() {
  const { data: ui } = usePresentation();
  const { data: offers = [] } = useOffers();
  const { lang } = useStore();
  const bn = lang === "bn";
  const cfg = (
    ui as unknown as { entry_offer?: { enabled?: boolean; offer_id?: string; version?: string } }
  )?.entry_offer;
  const offer = offers.find((o) => o.id === cfg?.offer_id);
  const [open, setOpen] = useState(false);
  const key = `ecory-entry-offer:${offer?.id}:${cfg?.version || "1"}`;
  useEffect(() => {
    if (!cfg?.enabled || !offer) return;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {}
    const t = setTimeout(() => setOpen(true), 650);
    return () => clearTimeout(t);
  }, [cfg?.enabled, key, !!offer]);
  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(key, "seen");
    } catch {}
  };
  if (!open || !offer || !cfg?.enabled) return null;
  return (
    <aside
      role="dialog"
      aria-label={bn ? "বিশেষ অফার" : "Special offer"}
      className="ecory-entry-offer"
    >
      <button
        onClick={close}
        aria-label={bn ? "বন্ধ করুন" : "Close"}
        className="absolute right-2 top-2 rounded-full bg-black/5 p-1.5"
      >
        <X size={15} />
      </button>
      <Link
        to="/offers"
        search={{ offer: offer.id }}
        onClick={close}
        className="flex items-center gap-3 pr-5"
      >
        <img
          src={offer.image}
          alt=""
          className="h-24 w-20 shrink-0 rounded-2xl bg-white/70 object-contain"
        />
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider">
            {bn ? "আপনার জন্য বিশেষ অফার" : "A special offer for you"}
          </p>
          <h2 className="mt-1 text-sm font-semibold leading-snug">
            {bn ? offer.title_bn : offer.title_en || offer.title_bn}
          </h2>
          <p className="mt-2 flex items-center gap-2">
            <strong className="text-lg text-primary">{BDT(offer.price ?? 0)}</strong>
            <ArrowUpRight size={18} />
          </p>
        </div>
      </Link>
    </aside>
  );
}
