import { Link, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Home, ShoppingCart, PackageSearch, Stethoscope, ChevronLeft, Phone, MessageCircle } from "lucide-react";
import { useSettings, useStore } from "@/lib/store";
import logo from "@/assets/ecory-logo.png.asset.json";

export function Shell({ children, title }: { children: ReactNode; title?: string }) {
  const { t, lang, setLang, cart } = useStore();
  const router = useRouter();
  const { data: s } = useSettings();
  const count = cart.reduce((a, c) => a + c.qty, 0);
  const nav = [
    { to: "/", icon: Home, label: t("home") },
    { to: "/cart", icon: ShoppingCart, label: t("cart"), badge: count },
    { to: "/track", icon: PackageSearch, label: t("track") },
    { to: "/doctor", icon: Stethoscope, label: t("doctor") },
  ] as const;

  return (
    <div className="flex min-h-screen justify-center bg-background">
      <div className="relative flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-background md:my-6 md:h-[calc(100dvh-3rem)] md:rounded-4xl md:shadow-soft">
        <header className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
          {title ? (
            <button onClick={() => router.history.back()} className="rounded-full bg-card p-3 shadow-pill" aria-label={t("back")}>
              <ChevronLeft className="h-5 w-5" />
            </button>
          ) : (
            <Link to="/" className="shrink-0">
              <img src={logo.url} alt="ইকোরি" className="h-9 w-auto" />
            </Link>
          )}
          {title && <h1 className="min-w-0 flex-1 truncate text-center text-base font-bold">{title}</h1>}
          <div className="flex shrink-0 rounded-full bg-card p-1 shadow-pill text-xs font-semibold">
            {(["bn", "en"] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`rounded-full px-3 py-1.5 ${lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                {l === "bn" ? "বাং" : "EN"}
              </button>
            ))}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-5 pb-6 pt-2">{children}</main>

        {s && (s.support_phone || s.whatsapp) && (
          <div className="absolute bottom-24 right-4 z-20 flex flex-col gap-2">
            {s.whatsapp && (
              <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft">
                <MessageCircle className="h-5 w-5" />
              </a>
            )}
            {s.support_phone && (
              <a href={`tel:${s.support_phone}`} aria-label={t("call")} className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-background shadow-soft">
                <Phone className="h-5 w-5" />
              </a>
            )}
          </div>
        )}

        <nav className="bg-background px-4 pb-4 pt-2">
          <div className="grid grid-cols-4 rounded-full bg-card p-1.5 shadow-pill">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: true }}
                className="relative flex flex-col items-center gap-0.5 rounded-full py-2 text-[10px] font-medium text-muted-foreground"
                activeProps={{ className: "bg-primary text-primary-foreground" }}
              >
                <n.icon className="h-5 w-5" />
                <span className="max-w-full truncate px-1">{n.label}</span>
                {"badge" in n && n.badge > 0 && (
                  <span className="absolute right-3 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[9px] font-bold text-background">{n.badge}</span>
                )}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
