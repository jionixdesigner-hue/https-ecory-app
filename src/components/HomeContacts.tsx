import { EditableIcon, usePresentation } from "@/lib/presentation";
import { ImoContact } from "@/components/ImoContact";
import { Phone } from "lucide-react";
import { useContacts } from "@/lib/contacts";
import { useStore } from "@/lib/store";
export function HomeContacts() {
  const { support, socials, imoNumber } = useContacts();
  const { lang } = useStore();
  const {data:ui}=usePresentation();
  const circle=(key:string)=>`ecory-round-icon ecory-contact-icon flex h-11 w-11 overflow-hidden items-center justify-center rounded-full ${ui?.icons[key]?"bg-transparent":"bg-accent-foreground text-white"}`;
  const imo = socials.find((s) => s.key === "imo")?.href;
  const wa = (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M20.5 11.8a8.5 8.5 0 0 1-12.7 7.4L3 21l1.7-4.9a8.5 8.5 0 1 1 15.8-4.3Z" />
      <path d="M8 7.5c-.9 2.5 2.1 6.3 5.8 7.9 1.6.6 2.8-.3 2.8-1.5l-2.7-1.3-.9 1c-1.6-.6-2.9-1.9-3.6-3.5l.9-.9L9 7.1Z" />
    </svg>
  );
  const imoIcon = (
    <svg viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">
      <path
        d="M24 13c0 6-5 10-11 10H4l2-4a10 10 0 1 1 18-6Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <text x="5" y="16" fontSize="9" fontWeight="700" fill="currentColor">
        imo
      </text>
    </svg>
  );
  return (
    <div className="flex flex-col items-end gap-2">
      {[
        {
          href: support.callHref,
          label: lang === "bn" ? "কল করুন" : "Call",
          key:"contact_call", icon: <EditableIcon name="icon_phone"><Phone size={22} /></EditableIcon>,
        },
        { key:"contact_whatsapp", href: support.whatsappHref, label: "WhatsApp", icon: wa },
        { key:"contact_imo", href: imo, label: "IMO", icon: imoIcon },
      ].map((x) =>
        x.label === "IMO" && imoNumber ? (
          <ImoContact key="IMO" number={imoNumber} bn={lang === "bn"} className={circle(x.key)}><EditableIcon name="contact_imo" className="h-full w-full" fill>{imoIcon}</EditableIcon></ImoContact>
        ) : x.href ? (
          <a
            key={x.label}
            href={x.href}
            target={x.href.startsWith("tel:") ? undefined : "_blank"}
            rel="noopener noreferrer"
            aria-label={x.label}
            className={circle(x.key)}
          >
            <EditableIcon name={x.key} className="h-full w-full" fill>{x.icon}</EditableIcon>
          </a>
        ) : (
          <button
            key={x.label}
            type="button"
            disabled
            aria-label={lang === "bn" ? "IMO নম্বর এখনো যোগ হয়নি" : "IMO number not configured"}
            className="ecory-round-icon flex h-11 w-11 items-center justify-center rounded-full border bg-white text-muted-foreground opacity-50"
          >
            <EditableIcon name={x.key} className="h-full w-full" fill>{x.icon}</EditableIcon>
          </button>
        ),
      )}
    </div>
  );
}
