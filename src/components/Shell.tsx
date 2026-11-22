import { parentPage } from "@/lib/page-parent";
import "@/compact.css";
import { useAppBack } from "@/lib/app-back";
import { DataConnectionNotice } from "./DataConnectionNotice";
import { configuredMenu, NAV_DEFAULTS } from "@/lib/app-menus";
import { useReadableText } from "@/lib/use-readable-text";
import { EditableIcon, FONT_CONTROLS, usePresentation, UploadedIcon } from "@/lib/presentation";
import type { CSSProperties } from "react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import {
  Home,
  ShoppingBag,
  ShoppingCart,
  PackageSearch,
  Stethoscope,
  ChevronLeft,
  Menu,
  BadgeCheck,
  HeartPulse,
  UserRound,
  Camera,
  BookOpen,
  MapPin,
  ShieldCheck,
  Heart,
  Info,
  Phone,
} from "lucide-react";
import { HomeContacts } from "@/components/HomeContacts";
import { NotificationBell } from "@/components/Notifications";
import { useStore } from "@/lib/store";
import { BrandImage, useBranding } from "@/lib/branding";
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
  onBack,
  hideNavigation = false,
  headerAction,
}: {
  children: ReactNode;
  title?: string;
  bottomBar?: ReactNode;
  commerceActions?: boolean;
  onBack?: (() => void) | undefined;
  hideNavigation?: boolean;
  headerAction?: ReactNode;
}) {
  const { data: branding } = useBranding();
  const { data: ui } = usePresentation();
  const typeStyle = Object.fromEntries(
    FONT_CONTROLS.map((f) => [
      `--ecory-${f.key}-size`,
      `${Math.max(f.min, Math.min(f.max, Number(ui?.fonts[f.key]) || f.value))}px`,
    ]),
  ) as CSSProperties;
  const { t, lang, cart, favourites } = useStore();
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => {
    document.title = `${title || (lang === "bn" ? "ইকোরি — প্রাকৃতিক পণ্য" : "Ecory — Natural products")} — ${branding?.name_en || "Ecory"}`;
  }, [title, lang, branding?.name_en]);
  useEffect(() => {
    const previous = FONT_CONTROLS.map(
      (f) =>
        [f.key, document.documentElement.style.getPropertyValue(`--ecory-${f.key}-size`)] as const,
    );
    FONT_CONTROLS.forEach((f) =>
      document.documentElement.style.setProperty(
        `--ecory-${f.key}-size`,
        `${Math.max(f.min, Math.min(f.max, Number(ui?.fonts[f.key]) || f.value))}px`,
      ),
    );
    return () =>
      previous.forEach(([key, value]) =>
        value
          ? document.documentElement.style.setProperty(`--ecory-${key}-size`, value)
          : document.documentElement.style.removeProperty(`--ecory-${key}-size`),
      );
  }, [ui?.fonts]);
  const isProductPage = /^\/product\/[^/]+\/?$/.test(pathname);
  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  const mainScrollRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const container = mainScrollRef.current;
    if (!container) return;
    // Routes share this inner scroller. A new product/offer must start at its image,
    // even when React reuses the same Shell and the document itself never scrolls.
    const reset = () => container.scrollTo({ top: 0, left: 0, behavior: "instant" });
    reset();
    // Keep the reset after the router's navigation/scroll-restoration work as well.
    const frame = requestAnimationFrame(reset);
    return () => cancelAnimationFrame(frame);
  }, [pathname, searchStr]);
  const goBack = () => {
    if (onBack) return onBack();
    void router.navigate({ to: parentPage(pathname, searchStr) || "/", replace: true });
  };
  useAppBack(goBack, pathname !== "/" || !!onBack);
  const count = cart.reduce((a, c) => a + c.qty, 0);
  const nav = configuredMenu(ui?.nav_items, NAV_DEFAULTS)
    .filter((x) => x.visible)
    .map((x) => ({
      ...x,
      iconSource: x.icon,
      to: x.target,
      label: lang === "bn" ? x.bn : x.en,
      icon:
        (
          {
            home: Home,
            cart: ShoppingCart,
            products: ShoppingBag,
            doctor: Stethoscope,
            profile: UserRound,
          } as Record<string, typeof Home>
        )[x.id] || ShoppingBag,
    }));
  const menu = [
    { to: "/", icon: Home, label: t("home") },
    { to: "/profile", icon: UserRound, label: t("profile") },
    { to: "/products", icon: ShoppingBag, label: t("products") },
    { to: "/cart", icon: ShoppingCart, label: t("cart") },
    { to: "/track", icon: PackageSearch, label: t("track") },
    { to: "/reviews", icon: Camera, label: t("reviews") },
    { to: "/certifications", icon: BadgeCheck, label: t("certs") },
    { to: "/doctor", icon: Stethoscope, label: lang === "bn" ? "ডাক্তার" : "Doctor" },
    { to: "/outlets", icon: MapPin, label: t("outlets") },
    { to: "/about", icon: Info, label: lang === "bn" ? "আমাদের সম্পর্কে" : "About" },
    { to: "/contact", icon: Phone, label: lang === "bn" ? "যোগাযোগ" : "Contact" },
  ] as const;
  const navKey: Record<string, string> = {
    "/": "home",
    "/cart": "cart",
    "/products": "products",
    "/doctor": "doctor",
    "/profile": "profile",
  };
  const menuKey: Record<string, string> = {
    "/reviews": "reviews",
    "/track": "track",
    "/certifications": "certificates",
    "/outlets": "outlets",
    "/doctor": "doctor",
    "/about": "about",
    "/contact": "contact",
  };

  const readableTextRef = useReadableText();

  return (
    <div
      ref={readableTextRef}
      style={typeStyle}
      className="ecory-consumer ecory-compact flex min-h-screen justify-center bg-background"
    >
      <div data-has-dock={Boolean(bottomBar || (!isProductPage && !hideNavigation))} className="ecory-app-frame relative flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-background">
        <header className="ecory-app-header relative flex min-h-16 shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-4">
          {title ? (
            <Button
              variant="secondary"
              size="icon"
              onClick={goBack}
              className="ecory-back-button rounded-full bg-card shadow-pill"
              aria-label={t("back")}
            >
              <EditableIcon name="header_back">
                <EditableIcon name="icon_chevron_left">
                  <ChevronLeft className="h-5 w-5" />
                </EditableIcon>
              </EditableIcon>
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
                  <EditableIcon name="header_menu">
                    <EditableIcon name="icon_menu">
                      <Menu className="h-5 w-5" />
                    </EditableIcon>
                  </EditableIcon>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-[86%] max-w-sm overflow-y-auto overscroll-contain border-0 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
              >
                <SheetHeader className="text-left">
                  <BrandImage
                    src={branding?.menu_logo || branding?.app_logo}
                    alt={
                      lang === "bn" ? branding?.name_bn || "ইকোরি" : branding?.name_en || "Ecory"
                    }
                    className="h-10 max-w-full object-contain self-start"
                  />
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
                        search={true}
                        className="ecory-menu-row flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold hover:bg-primary-soft"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft">
                          <EditableIcon
                            name={
                              menuKey[item.to]
                                ? `menu_${menuKey[item.to]}`
                                : `nav_${navKey[item.to]}`
                            }
                            className="h-5 w-5"
                          >
                            <item.icon className="h-4 w-4 text-accent-foreground" />
                          </EditableIcon>
                        </span>
                        <span className="ecory-menu-label">{item.label}</span>
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          )}
          {title ? (
            <span className="min-w-0 flex-1" aria-hidden="true" />
          ) : (
            <Link to="/" className="flex min-w-0 flex-1 justify-center">
              <BrandImage
                src={branding?.app_logo}
                alt={lang === "bn" ? branding?.name_bn || "ইকোরি" : branding?.name_en || "Ecory"}
                className="h-9 max-w-full object-contain"
              />
            </Link>
          )}
          <div className="flex shrink-0 items-center gap-2">
            {headerAction}
            {(commerceActions || isProductPage) && (
              <>
                {commerceActions && <NotificationBell />}
                {commerceActions && (
                  <Link
                    to="/favourites"
                    aria-label={t("favourites")}
                    className="relative flex h-10 w-10 items-center justify-center rounded-full bg-card shadow-pill"
                  >
                    <EditableIcon name="icon_heart">
                      <Heart
                        className={`h-5 w-5 ${favourites.length ? "fill-primary text-primary" : ""}`}
                      />
                    </EditableIcon>
                    {favourites.length > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground">
                        {favourites.length}
                      </span>
                    )}
                  </Link>
                )}
                <Link
                  to="/cart"
                  data-cart-target="header"
                  aria-label={t("cart")}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full bg-card shadow-pill"
                >
                  <EditableIcon name="header_cart">
                    <EditableIcon name="icon_shopping_cart">
                      <ShoppingCart className="h-5 w-5" />
                    </EditableIcon>
                  </EditableIcon>
                  {count > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground">
                      {count}
                    </span>
                  )}
                </Link>
              </>
            )}
          </div>
        </header>

        <main ref={mainScrollRef} className="ecory-app-content overscroll-soft min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-2">
          <DataConnectionNotice />
          {children}
        </main>

        {bottomBar && (
          <div
            className={`ecory-app-bottom-bar relative z-30 shrink-0 px-4 pt-2 ${isProductPage ? "pb-[max(1rem,env(safe-area-inset-bottom))]" : ""}`}
          >
            {bottomBar}
          </div>
        )}

        {pathname === "/" && (
          <div className="absolute bottom-28 right-4 z-20">
            <HomeContacts />
          </div>
        )}

        {!isProductPage && !hideNavigation && (
          <nav className="ecory-app-navigation shrink-0 bg-background px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <div className="flex items-stretch justify-between gap-1 overflow-x-auto rounded-full border border-border/60 bg-card p-1.5 shadow-soft">
              {nav.map((n) => {
                const active = pathname === n.to.split(/[?#]/)[0];
                const external = n.to.startsWith("https:");
                const NavLink = external ? "a" : Link;
                return (
                  <NavLink
                    key={n.id}
                    {...(external
                      ? { href: n.to, target: "_blank", rel: "noopener noreferrer" }
                      : { to: n.to })}
                    className={`ecory-nav-item relative flex h-14 min-w-[52px] items-center justify-center rounded-full px-1 ${active ? "is-active flex-[1.8] bg-primary text-primary-foreground" : "flex-1"}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className="ecory-nav-icon absolute flex h-7 w-7 items-center justify-center">
                      <UploadedIcon
                        src={
                          n.iconSource.startsWith("https:") ? n.iconSource : ui?.icons[n.iconSource]
                        }
                        monochrome
                      >
                        <n.icon
                          className={`h-5 w-5 transition-colors duration-200 ${active ? "text-primary-foreground" : "text-muted-foreground"}`}
                        />
                      </UploadedIcon>
                    </span>
                    <span
                      className={`ecory-nav-label absolute max-w-full truncate text-center text-[10px] leading-none transition-colors duration-200 ${active ? "font-bold text-primary-foreground" : "px-0.5 font-medium text-muted-foreground"}`}
                    >
                      {n.label}
                    </span>
                  </NavLink>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

