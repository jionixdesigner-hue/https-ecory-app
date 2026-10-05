import { EditableIcon } from "@/lib/presentation";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Play, X } from "lucide-react";
import { useStore, pick, contentText } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type Review = Tables<"reviews">;

export function useReviews() {
  return useQuery({
    queryKey: ["reviews", "public"],
    refetchInterval: 60000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("hidden", false)
        .order("sort")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Review[];
    },
  });
}

const ytId = (u: string) => u.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1];

export function ReviewGallery({
  productId,
  limit,
  filters = true,
}: {
  productId?: string;
  limit?: number;
  filters?: boolean;
}) {
  const { data = [] } = useReviews();
  const { lang } = useStore();
  const bn = lang === "bn";
  const [f, setF] = useState<"all" | "video" | "image">("all");
  const [open, setOpen] = useState<Review | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({preventScroll:true});
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      previous?.focus({preventScroll:true});
    };
  }, [open]);
  let list = productId ? data.filter((r) => r.product_id === productId) : data;
  const hasImg = list.some((r) => r.media_type === "image");
  if (f !== "all") list = list.filter((r) => r.media_type === f);
  if (limit) list = list.slice(0, limit);
  if (!data.length) return null;

  return (
    <div>
      {filters && (
        <div className="mb-3 flex gap-2">
          {(
            [
              ["all", bn ? "সব" : "All"],
              ["video", bn ? "ভিডিও" : "Video"],
              ["image", bn ? "ছবি" : "Images"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setF(k)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${f === k ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}
            >
              {l}
            </button>
          ))}
        </div>
      )}
      {list.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">
          {f === "image" && !hasImg
            ? bn
              ? "এখনো কোনো ছবি রিভিউ নেই"
              : "No image reviews yet"
            : "—"}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {list.map((r) => {
            const id = r.media_type === "video" ? ytId(r.media_url) : undefined;
            const thumb = id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : r.media_url;
            return (
              <button key={r.id} onClick={() => setOpen(r)} className="group text-left">
                <div className="relative aspect-video overflow-hidden rounded-2xl bg-secondary">
                  {r.media_type === "video" && !id ? (
                    <video
                      src={r.media_url}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <img decoding="async"
                      src={thumb}
                      alt={pick(r, "text", lang) || (bn ? "রিভিউ" : "Review")}
                      loading="lazy"
                      className={`h-full w-full ${r.media_type === "video" ? "object-cover" : "object-contain"}`}
                    />
                  )}
                  {r.media_type === "video" && (
                    <span className="absolute inset-0 flex items-center justify-center bg-foreground/10">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft">
                        <EditableIcon name="icon_play"><Play className="ml-0.5 h-4 w-4 fill-current" /></EditableIcon>
                      </span>
                    </span>
                  )}
                </div>
                {contentText(r, "name", lang) && (
                  <p className="mt-1.5 text-xs font-bold">{contentText(r, "name", lang)}</p>
                )}
                {pick(r, "text", lang) && (
                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                    {pick(r, "text", lang)}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}
      {open && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? "গ্রাহকের রিভিউ" : "Customer review"}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/80 p-4"
          onClick={() => setOpen(null)}
        >
          <button
            ref={closeRef}
            aria-label={bn ? "বন্ধ করুন" : "Close"}
            onClick={() => setOpen(null)}
            className="absolute right-4 top-4 rounded-full bg-background p-2"
          >
            <EditableIcon name="icon_x"><X className="h-5 w-5" /></EditableIcon>
          </button>
          <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            {open.media_type === "video" && ytId(open.media_url) ? (
              <iframe
                src={`https://www.youtube.com/embed/${ytId(open.media_url)}?rel=0&playsinline=1&autoplay=1`}
                title={pick(open, "text", lang)}
                style={{ aspectRatio: open.aspect || "16/9" }}
                className="max-h-[80vh] w-full rounded-2xl bg-foreground"
                allow="autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            ) : open.media_type === "video" ? (
              <video
                src={open.media_url}
                controls
                autoPlay
                playsInline
                className="max-h-[80vh] w-full rounded-2xl"
              />
            ) : (
              <img decoding="async"
                src={open.media_url}
                alt={pick(open, "text", lang)}
                className="max-h-[85vh] w-full rounded-2xl object-contain"
              />
            )}
            {pick(open, "text", lang) && (
              <p className="mt-3 text-center text-sm text-background">{pick(open, "text", lang)}</p>
            )}
          </div>
        </div>, document.body
      )}
    </div>
  );
}
