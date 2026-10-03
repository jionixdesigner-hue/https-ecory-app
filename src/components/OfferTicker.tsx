import { Megaphone } from "lucide-react";
import { NumberText } from "@/components/NumberText";
import { useSettings, useStore } from "@/lib/store";
export function OfferTicker() {
  const { data: s } = useSettings();
  const { lang } = useStore();
  const message = (lang === "bn" ? s?.ticker_bn : s?.ticker_en)?.trim();
  if (!s?.ticker_enabled || !message) return null;
  return (
    <div
      className="offer-ticker mt-3 flex min-h-12 items-center overflow-hidden rounded-xl border border-primary/25 text-[15px] font-semibold text-accent-foreground"
      aria-label={message}
    >
      <span className="sr-only">{message}</span>
      <span aria-hidden="true" className="offer-ticker-icon flex w-11 shrink-0 self-stretch items-center justify-center border-r border-primary/20 bg-primary/15">
        <Megaphone size={19} strokeWidth={1.8} />
      </span>
      <div className="min-w-0 flex-1 overflow-hidden py-3">
        <div aria-hidden="true" className="offer-ticker-motion whitespace-nowrap">
          <NumberText value={message} />
        </div>
      </div>
    </div>
  );
}
