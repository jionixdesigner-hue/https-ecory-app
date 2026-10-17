import { EditableIcon } from "@/lib/presentation";
import { useNavigate } from "@tanstack/react-router";
import { appOfferTarget, useOffers } from "@/lib/offers";
import { usePresentation } from "@/lib/presentation";
import { Megaphone } from "lucide-react";
import { NumberText } from "@/components/NumberText";
import { useSettings, useStore } from "@/lib/store";
export function OfferTicker() {
  const { data: s } = useSettings();
  const { lang } = useStore();
  const { data: ui } = usePresentation();
  const nav = useNavigate();
  const { data: offers = [] } = useOffers();
  const target = appOfferTarget(ui?.ticker_link || "", offers);
  const message = (lang === "bn" ? s?.ticker_bn : s?.ticker_en)?.trim();
  if (!s?.ticker_enabled || !message) return null;
  return (
    <button
      type="button"
      onClick={() =>
        void (target
          ? nav({ to: "/checkout", search: target })
          : nav({ to: "/offers", search: { offer: undefined } }))
      }
      className="offer-ticker mt-3 flex min-h-10 w-full items-center overflow-hidden border-y border-primary/15 bg-primary text-white"
      aria-label={message}
    >
      <span className="sr-only">{message}</span>
      <span
        aria-hidden="true"
        className="offer-ticker-icon flex w-9 shrink-0 self-stretch items-center justify-center"
      >
        <EditableIcon name="icon_megaphone">
          <Megaphone size={19} strokeWidth={1.8} />
        </EditableIcon>
      </span>
      <div className="min-w-0 flex-1 overflow-hidden py-2">
        <div aria-hidden="true" className="offer-ticker-motion whitespace-nowrap">
          <NumberText value={message} />
        </div>
      </div>
    </button>
  );
}
