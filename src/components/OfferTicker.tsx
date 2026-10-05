import { EditableIcon } from "@/lib/presentation";
import { useNavigate } from "@tanstack/react-router";
import { safeOfferLink, usePresentation } from "@/lib/presentation";
import { Megaphone } from "lucide-react";
import { NumberText } from "@/components/NumberText";
import { useSettings, useStore } from "@/lib/store";
export function OfferTicker() {
  const { data: s } = useSettings();
  const { lang } = useStore();
  const {data:ui}=usePresentation();
  const nav=useNavigate();
  const href=safeOfferLink(ui?.ticker_link||"");
  const message = (lang === "bn" ? s?.ticker_bn : s?.ticker_en)?.trim();
  if (!s?.ticker_enabled || !message) return null;
  return (
    <div
      className="offer-ticker mt-3 flex min-h-10 items-center overflow-hidden border-y border-primary/15 text-accent-foreground"
      role={href?"link":undefined} tabIndex={href?0:undefined}
      onClick={()=>{if(href)void nav({href});}}
      onKeyDown={e=>{if(href&&(e.key==="Enter"||e.key===" ")){e.preventDefault();void nav({href});}}}
      aria-label={message}
    >
      <span className="sr-only">{message}</span>
      <span aria-hidden="true" className="offer-ticker-icon flex w-9 shrink-0 self-stretch items-center justify-center">
        <EditableIcon name="icon_megaphone"><Megaphone size={19} strokeWidth={1.8} /></EditableIcon>
      </span>
      <div className="min-w-0 flex-1 overflow-hidden py-2">
        <div aria-hidden="true" className="offer-ticker-motion whitespace-nowrap">
          <NumberText value={message} />
        </div>
      </div>
    </div>
  );
}
