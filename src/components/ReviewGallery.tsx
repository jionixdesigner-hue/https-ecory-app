import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Play, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type Review = Tables<"reviews">;

export function useReviews() {
  return useQuery({
    queryKey: ["reviews", "public"],
    queryFn: async () => {
      const { data, error } = await supabase.from("reviews").select("*").eq("hidden", false).order("sort").order("created_at", { ascending: false });
      if (error) throw error;
      return data as Review[];
    },
  });
}

const ytId = (u: string) => u.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1];

export function ReviewGallery({ productId, limit, filters = true }: { productId?: string; limit?: number; filters?: boolean }) {
  const { data = [] } = useReviews();
  const [f, setF] = useState<"all" | "video" | "image">("all");
  const [open, setOpen] = useState<Review | null>(null);
  let list = productId ? data.filter((r) => r.product_id === productId) : data;
  const hasImg = list.some((r) => r.media_type === "image");
  if (f !== "all") list = list.filter((r) => r.media_type === f);
  if (limit) list = list.slice(0, limit);
  if (!data.length) return null;

  return (
    <div>
      {filters && (
        <div className="mb-3 flex gap-2">
          {([["all", "সব"], ["video", "ভিডিও"], ["image", "ছবি"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setF(k)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${f === k ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}>{l}</button>
          ))}
        </div>
      )}
      {list.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">{f === "image" && !hasImg ? "এখনো কোনো ছবি রিভিউ নেই" : "—"}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {list.map((r) => {
            const id = r.media_type === "video" ? ytId(r.media_url) : undefined;
            const thumb = id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : r.media_url;
            return (
              <button key={r.id} onClick={() => setOpen(r)} className="group text-left">
                <div className="relative aspect-video overflow-hidden rounded-2xl bg-secondary">
                  <img src={thumb} alt={r.text_bn || "রিভিউ"} loading="lazy" className={`h-full w-full ${r.media_type === "video" ? "object-cover" : "object-contain"}`} />
                  {r.media_type === "video" && (
                    <span className="absolute inset-0 flex items-center justify-center bg-foreground/10">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft"><Play className="ml-0.5 h-4 w-4 fill-current" /></span>
                    </span>
                  )}
                </div>
                {r.name && <p className="mt-1.5 text-xs font-bold">{r.name}</p>}
                {r.text_bn && <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">{r.text_bn}</p>}
              </button>
            );
          })}
        </div>
      )}
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/80 p-4" onClick={() => setOpen(null)}>
          <button aria-label="Close" className="absolute right-4 top-4 rounded-full bg-background p-2"><X className="h-5 w-5" /></button>
          <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            {open.media_type === "video" && ytId(open.media_url) ? (
              <iframe src={`https://www.youtube.com/embed/${ytId(open.media_url)}?rel=0&playsinline=1`} title={open.text_bn} style={{ aspectRatio: open.aspect || "16/9" }} className="max-h-[80vh] w-full rounded-2xl bg-foreground" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
            ) : open.media_type === "video" ? (
              <video src={open.media_url} controls playsInline className="max-h-[80vh] w-full rounded-2xl" />
            ) : (
              <img src={open.media_url} alt={open.text_bn} className="max-h-[85vh] w-full rounded-2xl object-contain" />
            )}
            {open.text_bn && <p className="mt-3 text-center text-sm text-background">{open.text_bn}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
