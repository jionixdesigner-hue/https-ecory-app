import { useAppBack } from "@/lib/app-back";
import { EditableIcon } from "@/lib/presentation";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@/lib/query";
import { Play, X } from "lucide-react";
import { useStore, pick, contentText } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { reviewStats } from "@/lib/merchandising";
import type { Tables } from "@/integrations/supabase/types";

type Review = Tables<"reviews">;

export function useReviews(productId?: string, page = 0, mediaType = "all") {
  return useQuery({
    queryKey: ["reviews", "public", productId || "all", page, mediaType],
    refetchInterval: 300000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      let request = supabase.from("reviews").select("*").eq("hidden", false);
      if (productId) request = request.eq("product_id", productId);
      if (mediaType !== "all") request = request.eq("media_type", mediaType);
      const { data, error } = await request
        .order("sort")
        .order("created_at", { ascending: false })
        .order("id")
        .range(page * 24, page * 24 + 23);
      if (error) throw error;
      return data as Review[];
    },
  });
}
export function useReviewRatings() {
  return useQuery({
    queryKey: ["review-ratings"],
    staleTime: 300000,
    refetchInterval: 300000,
    queryFn: async () => {
      const db = supabase as SupabaseClient;
      const result = await db.rpc("public_product_review_stats");
      if (!result.error)
        return Object.fromEntries(
          (result.data as { product_id: string; count: number; rating: number | null }[]).map(
            (row) => [
              row.product_id,
              { count: Number(row.count), rating: row.rating == null ? null : Number(row.rating) },
            ],
          ),
        );
      // Backward compatibility until the accompanying SQL is installed.
      if (result.error.code !== "PGRST202" && result.error.code !== "42883") throw result.error;
      const rows: { product_id: string | null; rating: number | null }[] = [];
      for (let offset = 0; ; offset += 500) {
        const batch = await supabase
          .from("reviews")
          .select("product_id,rating")
          .eq("hidden", false)
          .order("id")
          .range(offset, offset + 499);
        if (batch.error) throw batch.error;
        rows.push(...batch.data);
        if (batch.data.length < 500) break;
      }
      return Object.fromEntries(
        [...new Set(rows.map((row) => row.product_id).filter((id): id is string => !!id))].map(
          (id) => [id, reviewStats(rows, id)],
        ),
      );
    },
  });
}

function VideoPreview({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "160px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      src={visible ? src : undefined}
      muted
      playsInline
      preload={visible ? "metadata" : "none"}
      className="h-full w-full object-contain"
    />
  );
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
  const { lang } = useStore();
  const bn = lang === "bn";
  const [f, setF] = useState<"all" | "video" | "image">("all");
  const [page, setPage] = useState(0);
  const { data = [], isLoading, isError, refetch } = useReviews(productId, page, f);
  const [open, setOpen] = useState<Review | null>(null);
  useAppBack(() => setOpen(null), !!open, 100);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      previous?.focus({ preventScroll: true });
    };
  }, [open]);
  let list = productId ? data.filter((r) => r.product_id === productId) : data;
  const hasImg = list.some((r) => r.media_type === "image");
  if (f !== "all") list = list.filter((r) => r.media_type === f);
  if (limit) list = list.slice(0, limit);
  if (!data.length && !isLoading && !isError && page === 0 && f === "all") return null;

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
              onClick={() => {
                setF(k);
                setPage(0);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${f === k ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}
            >
              {l}
            </button>
          ))}
        </div>
      )}
      {isLoading ? (
        <p className="py-4 text-sm">{bn ? "লোড হচ্ছে…" : "Loading…"}</p>
      ) : isError ? (
        <button className="py-4 text-sm" onClick={() => void refetch()}>
          {bn ? "রিভিউ লোড হয়নি। আবার চেষ্টা করুন" : "Reviews unavailable. Retry"}
        </button>
      ) : list.length === 0 ? (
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
                    <VideoPreview src={r.media_url} />
                  ) : (
                    <img
                      decoding="async"
                      src={thumb}
                      alt={pick(r, "text", lang) || (bn ? "রিভিউ" : "Review")}
                      loading="lazy"
                      className={`h-full w-full ${r.media_type === "video" ? "object-cover" : "object-contain"}`}
                    />
                  )}
                  {r.media_type === "video" && (
                    <span className="absolute inset-0 flex items-center justify-center bg-foreground/10">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft">
                        <EditableIcon name="icon_play">
                          <Play className="ml-0.5 h-4 w-4 fill-current" />
                        </EditableIcon>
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
      {!limit && (page > 0 || data.length === 24) && (
        <div className="mt-3 flex items-center justify-center gap-3 text-sm">
          <button
            className="rounded-lg border px-3 py-2 disabled:opacity-40"
            disabled={!page || isLoading}
            onClick={() => setPage((p) => p - 1)}
          >
            {bn ? "আগের পাতা" : "Previous"}
          </button>
          <span>{page + 1}</span>
          <button
            className="rounded-lg border px-3 py-2 disabled:opacity-40"
            disabled={data.length < 24 || isLoading}
            onClick={() => setPage((p) => p + 1)}
          >
            {bn ? "পরের পাতা" : "Next"}
          </button>
        </div>
      )}
      {open &&
        createPortal(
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
              <EditableIcon name="icon_x">
                <X className="h-5 w-5" />
              </EditableIcon>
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
                <img
                  decoding="async"
                  src={open.media_url}
                  alt={pick(open, "text", lang)}
                  className="max-h-[85vh] w-full rounded-2xl object-contain"
                />
              )}
              {pick(open, "text", lang) && (
                <p className="mt-3 text-center text-sm text-background">
                  {pick(open, "text", lang)}
                </p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
