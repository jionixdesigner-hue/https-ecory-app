import { parentPage } from "@/lib/page-parent";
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
  showHeaderTitle = false,
}: {
  children: ReactNode;
  title?: string;
  bottomBar?: ReactNode;
  commerceActions?: boolean;
  onBack?: (() => void) | undefined;
  hideNavigation?: boolean;
  headerAction?: ReactNode;
  showHeaderTitle?: boolean;
}) {
  const contentRef = useRef<HTMLElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const content = contentRef.current;
    const dock = dockRef.current;
    if (!content || !dock) return;
    const update = () => content.style.setProperty("--ecory-dock-height", `${dock.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(dock);
    return () => observer.disconnect();
  }, []);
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
  const loadingProduct = useRouterState({
    select: (state) => state.isLoading && /^\/product\/[^/]+\/?$/.test(state.location.pathname),
  });
  useLayoutEffect(() => {
    if (pathname !== "/") return;
    if (contentRef.current) contentRef.current.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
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
      icon: x.target.split(/[?#]/)[0] === "/doctor" ? Stethoscope :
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
      className="ecory-consumer flex min-h-screen justify-center bg-background"
    >
      <div className="relative flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-background md:my-6 md:h-[calc(100dvh-3rem)] md:rounded-4xl md:shadow-soft">
        <header className={`ecory-app-header relative flex shrink-0 items-center justify-between px-5 ${isProductPage ? "min-h-12 gap-2 py-1" : "min-h-16 gap-3 pb-2 pt-4"}`}>
          {title ? (
            <Button
              variant="secondary"
              size="icon"
              onClick={goBack}
              className={`ecory-back-button rounded-full bg-card shadow-pill ${isProductPage ? "h-9 w-9" : ""}`}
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
                  variant="ghost"
                  size="icon"
                  className="ecory-menu-toggle !h-10 !w-10 shrink-0 rounded-full bg-card shadow-pill"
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
                className="ecory-menu-drawer w-[86%] max-w-sm overflow-y-auto overscroll-contain border-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
              >
                <SheetHeader className="text-left">
                  <BrandImage
                    src={branding?.menu_logo || branding?.app_logo}
                    alt={
                      lang === "bn" ? branding?.name_bn || "ইকোরি" : branding?.name_en || "Ecory"
                    }
                    className="h-10 max-w-full self-start object-contain dark:hidden"
                  />
                  <img
                    src="/ecory-logo-dark.webp"
                    alt={lang === "bn" ? "ইকোরি" : "Ecory"}
                    className="hidden h-10 max-w-full self-start object-contain dark:block"
                  />
                  <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
                  <SheetDescription className="ecory-menu-description">
                    {lang === "bn" ? "প্রকৃতির সাথে সুস্থ থাকুন" : "Stay healthy with nature"}
                  </SheetDescription>
                </SheetHeader>
                <nav className="mt-4 grid gap-1">
                  {menu.map((item, i) => (
                    <SheetClose asChild key={`${item.to}-${i}`}>
                      <Link
                        to={item.to}
                        search={true}
                        className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-xs font-semibold hover:bg-primary-soft"
                      >
                        <span className="ecory-menu-item-icon flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft">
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
                        {item.label}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          )}
          {title ? (
            showHeaderTitle ? (
              <h1 className="pointer-events-none absolute inset-x-24 truncate text-center text-base font-bold">
                {title}
              </h1>
            ) : (
              <span className="min-w-0 flex-1" aria-hidden="true" />
            )
          ) : (
            <Link to="/" className="flex min-w-0 flex-1 justify-center">
              <BrandImage
                src={branding?.app_logo}
                alt={lang === "bn" ? branding?.name_bn || "ইকোরি" : branding?.name_en || "Ecory"}
                className="h-9 max-w-full object-contain dark:hidden"
              />
              <img
                src="/ecory-logo-dark.webp"
                alt={lang === "bn" ? branding?.name_bn || "ইকোরি" : branding?.name_en || "Ecory"}
                className="hidden h-9 max-w-full object-contain dark:block"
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
                  className={`relative flex items-center justify-center rounded-full bg-card shadow-pill ${isProductPage ? "h-9 w-9" : "h-10 w-10"}`}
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

        <main ref={contentRef} className={`ecory-docked-content overscroll-soft min-h-0 flex-1 overflow-y-auto ${pathname === "/" ? "px-3 pt-0.5" : isProductPage ? "px-5 pt-1" : "px-5 pt-2"}`}>
          {loadingProduct && (
            <div role="status" className="mb-2 rounded-lg bg-card px-3 py-2 text-sm text-foreground">
              {lang === "bn" ? "পণ্য লোড হচ্ছে…" : "Loading product…"}
            </div>
          )}
          <DataConnectionNotice />
          {children}
        </main>

        {pathname === "/" && (
          <div className="absolute bottom-28 right-4 z-20">
            <HomeContacts />
          </div>
        )}

        <div ref={dockRef} className="ecory-dock">
          {bottomBar && (
            <div className="ecory-dock-actions">
              <div className="ecory-glass-surface">{bottomBar}</div>
            </div>
          )}
        {!isProductPage && !hideNavigation && (
          <nav className="ecory-dock-nav">
            <div className="ecory-glass-surface flex items-stretch justify-between gap-1 overflow-x-auto p-1.5 shadow-soft">
              {nav.map((n) => {
                const active = pathname === n.to.split(/[?#]/)[0];
                const isDoctor = n.to.split(/[?#]/)[0] === "/doctor";
                const external = n.to.startsWith("https:");
                const NavLink = external ? "a" : Link;
                return (
                  <NavLink
                    key={n.id}
                    {...(external
                      ? { href: n.to, target: "_blank", rel: "noopener noreferrer" }
                      : { to: n.to })}
                    className={`ecory-nav-item relative flex h-14 min-w-[52px] items-center justify-center rounded-full px-1 ${isDoctor ? "ecory-doctor-nav !transition-none" : ""} ${active ? "is-active flex-[1.8] bg-primary text-primary-foreground" : "flex-1"}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className={`ecory-nav-icon absolute flex h-7 w-7 items-center justify-center ${isDoctor ? "!transition-none" : ""}`}>
                        <UploadedIcon
                          src={
                            n.iconSource.startsWith("https:")
                              ? n.iconSource
                              : ui?.icons[n.iconSource] || (isDoctor ? ui?.icons["nav_doctor"] : undefined)
                          }
                          monochrome
                        >
                          <n.icon className={`h-5 w-5 shrink-0 ${active ? "text-primary-foreground" : "text-muted-foreground"}`} />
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
    </div>
  );
}
