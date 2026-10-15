import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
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
    try { sessionStorage.setItem(key, "seen"); } catch {}
  };
  if (!open || !offer || !cfg?.enabled) return null;
  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value) close(); }}>
      <DialogContent aria-describedby={undefined} className="ecory-entry-offer">
        <p className="pr-8 text-sm font-semibold text-primary">{bn ? "আপনার জন্য বিশেষ অফার" : "A special offer for you"}</p>
        <Link to="/offers" search={{ offer: offer.id }} onClick={close} className="block aspect-square w-full overflow-hidden rounded-2xl bg-white">
          <img src={offer.image} alt={bn ? offer.title_bn : offer.title_en || offer.title_bn} className="h-full w-full object-contain p-3" />
        </Link>
        <DialogTitle className="text-xl font-semibold leading-snug">{bn ? offer.title_bn : offer.title_en || offer.title_bn}</DialogTitle>
        <div className="flex flex-wrap items-baseline gap-3">
          <strong className="text-3xl font-bold text-primary">{BDT(offer.price ?? 0)}</strong>
          {offer.old_price != null && offer.price != null && offer.old_price > offer.price && <del className="text-lg text-black">{BDT(offer.old_price)}</del>}
        </div>
        <Link to="/offers" search={{ offer: offer.id }} onClick={close} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-base font-semibold text-white">
          {bn ? "অফার দেখুন ও অর্ডার করুন" : "View offer & order"}<ArrowUpRight size={20} />
        </Link>
      </DialogContent>
    </Dialog>
  );
}
