// Makes light WebP copies of oversized catalog images (originals are kept).
// Triggered from the database (public.queue_media_optimization) with pg_net.
// The run key lives in Supabase Vault as "optimize_media_key"; nothing secret is in this file.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

Deno.serve(async (req) => {
  const db = createClient(URL_, KEY, { auth: { persistSession: false } });
  const { data: ok } = await db.rpc("optimize_media_key_matches", { k: req.headers.get("x-run-key") ?? "" });
  if (ok !== true) return new Response("forbidden", { status: 403 });
  const started = Date.now();
  const { data: jobs, error } = await db
    .from("media_optimization_jobs").select("name,target_width").eq("status", "pending").limit(8);
  if (error) return new Response(error.message, { status: 500 });
  const results: unknown[] = [];
  for (const job of jobs ?? []) {
    if (Date.now() - started > 45000) break;
    try {
      const path = job.name.split("/").map(encodeURIComponent).join("/");
      const r = await fetch(
        `${URL_}/storage/v1/render/image/authenticated/media/${path}?width=${job.target_width}&quality=78&resize=contain`,
        { headers: { Authorization: `Bearer ${KEY}`, apikey: KEY, Accept: "image/webp,image/*" } },
      );
      if (!r.ok) throw new Error(`render ${r.status}: ${(await r.text()).slice(0, 150)}`);
      const type = r.headers.get("content-type") ?? "image/webp";
      const ext = type.includes("webp") ? "webp" : type.includes("png") ? "png" : "jpg";
      const body = new Uint8Array(await r.arrayBuffer());
      const base = job.name.replace(/^imported-catalog\//, "").replace(/\.[a-z0-9]+$/i, "");
      const newName = `optimized/${base}-w${job.target_width}.${ext}`;
      const up = await db.storage.from("media").upload(newName, body, { contentType: type, upsert: true, cacheControl: "31536000" });
      if (up.error) throw new Error("upload: " + up.error.message);
      const signed = await db.storage.from("media").createSignedUrl(newName, TEN_YEARS);
      if (signed.error || !signed.data) throw new Error("sign: " + signed.error?.message);
      await db.from("media_optimization_jobs").update({
        status: "done", new_name: newName, new_url: signed.data.signedUrl,
        new_kb: Math.round(body.length / 1024), updated_at: new Date().toISOString(),
      }).eq("name", job.name);
      results.push({ name: job.name, kb: Math.round(body.length / 1024) });
    } catch (e) {
      await db.from("media_optimization_jobs").update({ status: "error", error: String(e).slice(0, 400), updated_at: new Date().toISOString() }).eq("name", job.name);
      results.push({ name: job.name, error: String(e) });
    }
  }
  return Response.json({ processed: results.length, results });
});
