import { NumberText } from "@/components/NumberText";
import { useSettings, useStore } from "@/lib/store";
export function OfferTicker() {
  const { data: s } = useSettings();
  const { lang } = useStore();
  const message = (lang === "bn" ? s?.ticker_bn : s?.ticker_en)?.trim();
  if (!s?.ticker_enabled || !message) return null;
  return (
    <div
      className="offer-ticker mt-3 overflow-hidden rounded-lg border border-primary/20 bg-primary-soft py-2.5 text-xs font-semibold text-accent-foreground"
      aria-label={message}
    >
      <span className="sr-only">{message}</span>
      <div aria-hidden="true" className="offer-ticker-motion whitespace-nowrap">
        <NumberText value={message} />
      </div>
    </div>
  );
}
