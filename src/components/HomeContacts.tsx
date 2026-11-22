import { EditableIcon } from "@/lib/presentation";
import { Phone } from "lucide-react";
import { useContacts } from "@/lib/contacts";
import { useStore } from "@/lib/store";
export function HomeContacts() {
  const { support } = useContacts();
  const { lang } = useStore();
  const circle=()=>`ecory-round-icon ecory-contact-icon flex h-11 w-11 overflow-hidden items-center justify-center rounded-full bg-[#ECEDE9] text-black`;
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
  return (
    <div className="flex flex-col items-end gap-2">
      {[
        {
          href: support.callHref,
          label: lang === "bn" ? "কল করুন" : "Call",
          key:"contact_call", icon: <EditableIcon name="icon_phone"><Phone size={22} /></EditableIcon>,
        },
        { key:"contact_whatsapp", href: support.whatsappHref, label: "WhatsApp", icon: wa },
      ].map((x) =>
        x.href ? (
          <a
            key={x.label}
            href={x.href}
            target={x.href.startsWith("tel:") ? undefined : "_blank"}
            rel="noopener noreferrer"
            aria-label={x.label}
            className={circle()}
          >
            <EditableIcon name={x.key} className="h-full w-full" fill>{x.icon}</EditableIcon>
          </a>
        ) : null,
      )}
    </div>
  );
}
