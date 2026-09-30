import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Home, ShoppingBag, ShoppingCart, PackageSearch, Stethoscope, ChevronLeft, Phone, MessageCircle, Menu, BadgeCheck, HeartPulse, UserRound, Camera, BookOpen, MapPin, ShieldCheck } from "lucide-react";
import { useSettings, useStore } from "@/lib/store";
import logo from "@/assets/ecory-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function Shell({ children, title, bottomBar }: { children: ReactNode; title?: string; bottomBar?: ReactNode }) {
  const { t, lang, setLang, cart } = useStore();
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { data: s } = useSettings();
  const count = cart.reduce((a, c) => a + c.qty, 0);
  const nav = [
    { to: "/", icon: Home, label: t("home") },
    { to: "/products", icon: ShoppingBag, label: t("allProducts") },
    { to: "/certifications", icon: BadgeCheck, label: t("certs") },
    { to: "/tips", icon: HeartPulse, label: t("healthTips") },
    { to: "/profile", icon: UserRound, label: t("profile") },
  ] as const;
  const menu = [
    ...nav,
    { to: "/track", icon: PackageSearch, label: t("track") },
    { to: "/doctor", icon: Stethoscope, label: t("doctor") },
    { to: "/reviews", icon: Camera, label: t("reviews") },
    { to: "/tips", icon: BookOpen, label: t("articles") },
    { to: "/outlets", icon: MapPin, label: t("outlets") },
    { to: "/admin", icon: ShieldCheck, label: lang === "bn" ? "অ্যাডমিন" : "Admin" },
  ] as const;

  return (
    <div className="flex min-h-screen justify-center bg-background">
      <div className="relative flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-background md:my-6 md:h-[calc(100dvh-3rem)] md:rounded-4xl md:shadow-soft">
        <header className="relative flex min-h-16 items-center justify-between gap-3 px-5 pb-2 pt-4">
          {title ? (
            <Button variant="secondary" size="icon" onClick={() => router.history.back()} className="rounded-full bg-card shadow-pill" aria-label={t("back")}>
              <ChevronLeft className="h-5 w-5" />
            </Button>
          ) : (
            <Sheet>
              <SheetTrigger asChild><Button variant="secondary" size="icon" className="rounded-full bg-card shadow-pill" aria-label={t("menu")}><Menu className="h-5 w-5" /></Button></SheetTrigger>
              <SheetContent side="left" className="w-[86%] max-w-sm border-0 p-5">
                <SheetHeader className="text-left">
                  <img src={logo.url} alt="ইকোরি" className="h-10 w-auto self-start" />
                  <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
                  <SheetDescription>{lang === "bn" ? "প্রকৃতির সাথে সুস্থ থাকুন" : "Stay healthy with nature"}</SheetDescription>
                </SheetHeader>
                <nav className="mt-7 grid gap-2">
                  {menu.map((item, i) => (
                    <SheetClose asChild key={`${item.to}-${i}`}>
                      <Link to={item.to} search={item.to === "/tips" && item.label === t("articles") ? { kind: "article" } : true} className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold hover:bg-primary-soft">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft"><item.icon className="h-4 w-4 text-accent-foreground" /></span>{item.label}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          )}
          {title ? <h1 className="min-w-0 flex-1 truncate text-center text-base font-bold">{title}</h1> : <Link to="/" className="absolute left-1/2 -translate-x-1/2"><img src={logo.url} alt="ইকোরি" className="h-9 w-auto" /></Link>}
          <div className="flex shrink-0 items-center gap-2">
          {!title && <Link to="/cart" aria-label={t("cart")} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-card shadow-pill"><ShoppingCart className="h-5 w-5" />{count > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground">{count}</span>}</Link>}
          {title && <div className="flex rounded-full bg-card p-1 shadow-pill text-xs font-semibold">
            {(["bn", "en"] as const).map((l) => (
                <Button
                  variant="ghost"
                  size="sm"
                key={l}
                onClick={() => setLang(l)}
                  className={`h-7 rounded-full px-2.5 ${lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                {l === "bn" ? "বাং" : "EN"}
                </Button>
            ))}
          </div>}
          </div>
        </header>

        <main className="overscroll-soft flex-1 overflow-y-auto px-5 pb-6 pt-2">{children}</main>

        {bottomBar && <div className="relative z-30 px-4 pt-2">{bottomBar}</div>}

        {s && (s.support_phone || s.whatsapp) && (
          <div className={`absolute right-4 z-20 flex flex-col gap-2 ${bottomBar ? "bottom-44" : "bottom-24"}`}>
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

        <nav className="bg-background px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <div className="flex items-stretch justify-between gap-1 rounded-[1.75rem] border border-border/60 bg-card p-1.5 shadow-soft">
            {nav.map((n) => {
              const active = pathname === n.to;
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  activeOptions={{ exact: n.to === "/" }}
                  className="flex h-16 min-w-11 flex-1 flex-col items-center justify-center gap-1 rounded-2xl transition-colors duration-200"
                  aria-current={active ? "page" : undefined}
                >
                  <span className={`flex h-7 w-9 items-center justify-center rounded-lg transition-colors duration-200 ${active ? "bg-primary-soft" : "bg-transparent"}`}>
                    <n.icon className={`h-5 w-5 transition-colors duration-200 ${active ? "text-primary" : "text-muted-foreground"}`} />
                  </span>
                  <span className={`max-w-full truncate text-center text-[10.5px] leading-none transition-colors duration-200 ${active ? "font-semibold text-primary" : "font-medium text-muted-foreground"}`}>
                    {n.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
