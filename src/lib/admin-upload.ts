import { supabase } from "@/integrations/supabase/client";

const OK = ["image/jpeg", "image/png", "application/pdf"];
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

function dims(file: File): Promise<{ w: number; h: number } | null> {
  if (!file.type.startsWith("image/")) return Promise.resolve(null);
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => { res({ w: img.naturalWidth, h: img.naturalHeight }); URL.revokeObjectURL(img.src); };
    img.onerror = () => res(null);
    img.src = URL.createObjectURL(file);
  });
}

/** Uploads an admin file (JPG/PNG/PDF) as-is — no recompression — and returns a long-lived URL. */
export async function uploadMedia(file: File, folder: string): Promise<{ url: string; warning?: string | undefined }> {
  if (!OK.includes(file.type)) throw new Error("শুধু JPG, JPEG, PNG বা PDF ফাইল দিন");
  if (file.size > 10 * 1024 * 1024) throw new Error("ফাইল ১০MB এর বেশি");
  const d = await dims(file);
  const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  const { data, error: e2 } = await supabase.storage.from("media").createSignedUrl(path, TEN_YEARS);
  if (e2 || !data) throw new Error(e2?.message ?? "লিংক তৈরি হয়নি");
  const warning = d && Math.min(d.w, d.h) < 600 ? `কম রেজোলিউশন (${d.w}×${d.h})। অন্তত ৮০০px দিন।` : undefined;
  return { url: data.signedUrl, warning };
}
