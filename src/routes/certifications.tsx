import { useEffect, useRef, useState } from "react";
import { EditableIcon } from "@/lib/presentation";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck } from "lucide-react";
import { Shell } from "@/components/Shell";
import { contentText, useStore, useTable } from "@/lib/store";

export const Route = createFileRoute("/certifications")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "সার্টিফিকেশন ও BSTI — ইকোরি" },
      { name: "description", content: "ইকোরির প্রোডাক্টের BSTI অনুমোদন ও অন্যান্য সার্টিফিকেশন।" },
      { property: "og:title", content: "সার্টিফিকেশন ও BSTI — ইকোরি" },
      {
        property: "og:description",
        content: "ইকোরির প্রোডাক্টের BSTI অনুমোদন ও অন্যান্য সার্টিফিকেশন।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Certs,
});

function Certs() {
  const { t, lang } = useStore();
  const { data = [] } = useTable("certifications");
  return (
    <Shell title={t("certs")}>
      <div className="grid grid-cols-2 gap-3">
        {data.map((c) => (
          <a key={c.id} href={c.doc_url || c.image || undefined} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-3xl bg-card shadow-pill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <CertificateCover key={c.doc_url || c.image || c.id}
              pdf={c.doc_url} image={c.image} title={contentText(c, "title", lang)} />
            <div className="p-3">
              <p className="text-sm font-bold">{contentText(c, "title", lang)}</p>
              <p className="text-xs text-muted-foreground">
                {contentText(c, "issuer", lang)}
                {c.cert_no ? ` · ${t("certNo")} ${c.cert_no}` : ""}
              </p>
              {c.doc_url && <p className="mt-2 text-xs font-medium text-accent-foreground">{lang === "bn" ? "সম্পূর্ণ PDF দেখুন ↗" : "View full PDF ↗"}</p>}
            </div>
          </a>
        ))}
      </div>
    </Shell>
  );
}

function CertificateCover({ pdf, image, title }: { pdf: string | null; image: string | null; title: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const target = frame.current;
    if (!pdf || !target) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "160px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [pdf]);

  useEffect(() => {
    const element = canvas.current;
    if (!visible || !pdf || !element) return;
    let stopped = false;
    let cancelRender: (() => void) | undefined;
    let destroyPdf: (() => Promise<void>) | undefined;
    void (async () => {
      try {
        const url = new URL(pdf, window.location.href);
        if (url.protocol !== "https:" && url.origin !== window.location.origin) return;
        const [pdfjs, worker] = await Promise.all([
          import("pdfjs-dist/legacy/build/pdf.mjs"),
          import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
        ]);
        if (stopped) return;
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        const loading = pdfjs.getDocument({ url: url.href, isEvalSupported: false, useWasm: false });
        destroyPdf = () => loading.destroy();
        const document = await loading.promise;
        const page = await document.getPage(1);
        if (stopped) return;
        const natural = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 520 / Math.max(natural.width, natural.height) });
        element.width = Math.ceil(viewport.width);
        element.height = Math.ceil(viewport.height);
        const render = page.render({ canvas: element, viewport });
        cancelRender = () => render.cancel();
        await render.promise;
        if (!stopped) setReady(true);
      } catch {
        // Leave the image or badge visible when the source cannot be rendered.
      } finally {
        await destroyPdf?.().catch(() => {});
        destroyPdf = undefined;
      }
    })();
    return () => {
      stopped = true;
      cancelRender?.();
      void destroyPdf?.().catch(() => {});
    };
  }, [pdf, visible]);

  return (
    <div ref={frame} className="relative flex aspect-[3/4] items-center justify-center overflow-hidden bg-primary-soft">
      {pdf && <canvas ref={canvas} role="img" aria-label={title}
        className="absolute inset-0 h-full w-full bg-white object-contain" hidden={!ready} />}
      {!ready && (image && !imageFailed ? (
        <img src={image} alt={title} loading="lazy" className="h-full w-full object-contain"
          onError={() => setImageFailed(true)} />
      ) : (
        <EditableIcon name="icon_badge_check"><BadgeCheck className="h-14 w-14 text-accent-foreground" /></EditableIcon>
      ))}
    </div>
  );
}
