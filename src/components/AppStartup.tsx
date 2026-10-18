import { useEffect, useState, type ReactNode } from "react";
import { useBranding, originalLogo } from "@/lib/branding";
import { usePresentation } from "@/lib/presentation";
import { useBanners, useCategories, useProducts, useSettings } from "@/lib/store";

/** Verify this launch's visual configuration before revealing the storefront. */
export function AppStartup({ children }: { children: ReactNode }) {
  const branding = useBranding(),
    presentation = usePresentation();
  const banners = useBanners(),
    categories = useCategories(),
    settings = useSettings();
  useProducts(); // Start the catalogue request in parallel, not after the animation.
  const [deadline, setDeadline] = useState(false);
  const [done, setDone] = useState(false);
  const settled = [branding, presentation, banners, categories, settings].every(
    (q) => !q.isLoading,
  );
  const ready = settled || deadline;
  useEffect(() => {
    const timer = setTimeout(() => setDeadline(true), 6000);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setDone(true), reduced ? 0 : 1000);
    return () => clearTimeout(timer);
  }, [ready]);
  if (done) return <>{children}</>;
  return (
    <div className="ecory-startup" role="status" aria-label="Ecory লোড হচ্ছে">
      <div className={`ecory-startup-box ${ready ? "ecory-startup-ready" : ""}`}>
        {branding.data ? (
          <img
            src={branding.data.app_logo || originalLogo}
            alt="Ecory"
            className="ecory-startup-logo"
            onError={(event) => {
              const image = event.currentTarget;
              if (!image.src.endsWith("/favicon.png")) image.src = "/favicon.png";
            }}
          />
        ) : (
          <span className="ecory-startup-spinner" />
        )}
      </div>
      <span className="mt-5 text-sm font-medium text-black">Ecory</span>
    </div>
  );
}
