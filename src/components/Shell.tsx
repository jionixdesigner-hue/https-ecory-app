import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  Home,
  ShoppingBag,
  ShoppingCart,
  PackageSearch,
  Stethoscope,
  ChevronLeft,
  Phone,
  MessageCircle,
  Menu,
  BadgeCheck,
  HeartPulse,
  UserRound,
  Camera,
  BookOpen,
  MapPin,
  ShieldCheck,
  Heart,
} from "lucide-react";
import { useStore } from "@/lib/store";
import logo from "@/assets/ecory-logo.png.asset.json";
import { useContacts } from "@/lib/contacts";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function Shell({
  children,
  title,
  bottomBar,
  commerceActions = false,
}: {
  children: ReactNode;
  title?: string;
  bottomBar?: ReactNode;
  commerceActions?: boolean;
}) {
  const SUPPORT = useContacts().support;
  const { t, lang, setLang, cart, favourites } = useStore();
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isProductPage = /^\/product\/[^/]+\/?$/.test(pathname);
  const goBack = () => {
    if (router.history.canGoBack()) router.history.back();
    else void router.navigate({ to: "/products", search: { category: undefined } });
  };
  const count = cart.reduce((a, c) => a + c.qty, 0);
  const nav = [
    { to: "/", icon: Home, label: t("home") },
    { to: "/products", icon: ShoppingBag, label: t("allProducts") },
    { to: "/tips", icon: HeartPulse, label: t("healthTips") },
    { to: "/profile", icon: UserRound, label: t("profile") },
  ] as const;
  const menu = [
    ...nav,
    { to: "/certifications", icon: BadgeCheck, label: t("certs") },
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
        <header className="relative flex min-h-16 shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-4">
          {title ? (
            <Button
              variant="secondary"
              size="icon"
              onClick={goBack}
              className="rounded-full bg-card shadow-pill"
              aria-label={t("back")}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
          ) : (
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="secondary"
                  size="icon"
                  className="rounded-full bg-card shadow-pill"
                  aria-label={t("menu")}
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[86%] max-w-sm border-0 p-5">
                <SheetHeader className="text-left">
                  <img src={logo.url} alt="ইকোরি" className="h-10 w-auto self-start" />
                  <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
                  <SheetDescription>
                    {lang === "bn" ? "প্রকৃতির সাথে সুস্থ থাকুন" : "Stay healthy with nature"}
                  </SheetDescription>
                </SheetHeader>
                <nav className="mt-7 grid gap-2">
                  {menu.map((item, i) => (
                    <SheetClose asChild key={`${item.to}-${i}`}>
                      <Link
                        to={item.to}
                        search={item.to === "/tips" && item.label === t("articles") ? { kind: "article" } : true}
                        className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold hover:bg-primary-soft"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft">
                          <item.icon className="h-4 w-4 text-accent-foreground" />
                        </span>
                        {item.label}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          )}
          {title ? (
            <h1 className="min-w-0 flex-1 truncate text-center text-base font-bold">{title}</h1>
          ) : (
            <Link to="/" className="absolute left-1/2 -translate-x-1/2">
              <img src={logo.url} alt="ইকোরি" className="h-9 w-auto" />
            </Link>
          )}
          <div className="flex shrink-0 items-center gap-2">
            {commerceActions && (
              <>
                <Link
                  to="/favourites"
                  aria-label={t("favourites")}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full bg-card shadow-pill"
                >
                  <Heart className={`h-5 w-5 ${favourites.length ? "fill-primary text-primary" : ""}`} />
                  {favourites.length > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground">
                      {favourites.length}
                    </span>
                  )}
                </Link>
                <Link
                  to="/cart"
                  aria-label={t("cart")}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full bg-card shadow-pill"
                >
                  <ShoppingCart className="h-5 w-5" />
                  {count > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground">
                      {count}
                    </span>
                  )}
                </Link>
              </>
            )}
            {title && !commerceActions && (
              <div className="flex rounded-full bg-card p-1 shadow-pill text-xs font-semibold">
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
              </div>
            )}
          </div>
        </header>

        <main className="overscroll-soft min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-2">{children}</main>

        {bottomBar && (
          <div
            className={`relative z-30 shrink-0 px-4 pt-2 ${isProductPage ? "pb-[max(1rem,env(safe-area-inset-bottom))]" : ""}`}
          >
            {bottomBar}
          </div>
        )}

        {!bottomBar && !isProductPage && (
          <div className="absolute bottom-28 right-4 z-20 flex flex-col gap-2">
            <a
              href={SUPPORT.whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp ${SUPPORT.whatsappDisplay}`}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft"
            >
              <MessageCircle className="h-5 w-5" />
            </a>
            <a
              href={SUPPORT.callHref}
              aria-label={`${t("call")} ${SUPPORT.callDisplay}`}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-background shadow-soft"
            >
              <Phone className="h-5 w-5" />
            </a>
          </div>
        )}

        {!isProductPage && (
          <nav className="shrink-0 bg-background px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <div className="flex items-stretch justify-between gap-1 rounded-full border border-border/60 bg-card p-1.5 shadow-soft">
              {nav.map((n) => {
                const active = pathname === n.to;
                return (
                  <Link
                    key={n.to}
                    to={n.to}
                    activeOptions={{ exact: n.to === "/" }}
                    className={`flex h-14 min-w-0 items-center justify-center rounded-full px-1 transition-all duration-300 ease-out ${active ? "flex-[1.55] flex-row gap-1.5 bg-primary text-primary-foreground" : "flex-1 flex-col gap-0.5"}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                      <n.icon
                        className={`h-5 w-5 transition-colors duration-200 ${active ? "text-primary-foreground" : "text-muted-foreground"}`}
                      />
                    </span>
                    <span
                      className={`max-w-full truncate text-center text-[10.5px] leading-none transition-colors duration-200 ${active ? "font-bold text-primary-foreground" : "px-0.5 font-medium text-muted-foreground"}`}
                    >
                      {n.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
