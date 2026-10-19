import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { collectSitemapPages, isSitemapRouteIncluded, sitemapPathForLocation, sitemapStaticPaths, sitemapXML, type SitemapEntry } from "@/lib/sitemap";

const BASE_URL = "https://ecory.app";
export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        const { createClient } = await import("@supabase/supabase-js");
        const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
        const url = process.env['SUPABASE_URL'];
        if (!key || !url) return new Response("Public content connection unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
        const client = createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith("sb_") && headers.get("Authorization") === "Bearer " + key) headers.delete("Authorization");
            headers.set("apikey", key);
            return fetch(input, { ...init, headers });
          } },
        });
        if (isSitemapRouteIncluded(router.routesById["/product/$id"])) {
          const rows = await collectSitemapPages(async (offset, size) => {
            const { data, error } = await client.from("products").select("id").eq("active", true).eq("status", "published").order("id").range(offset, offset + size - 1);
            if (error) throw error;
            return data ?? [];
          });
          for (const row of rows) {
            const location = router.buildLocation({ to: "/product/$id", params: { id: row.id }, search: () => ({}), hash: "" });
            const path = sitemapPathForLocation(router, location, "/product/$id");
            if (path) entries.push({ path });
          }
        }
        if (isSitemapRouteIncluded(router.routesById["/article/$id"])) {
          const rows = await collectSitemapPages(async (offset, size) => {
            const { data, error } = await client.from("posts").select("id").eq("status", "published").eq("kind", "article").order("id").range(offset, offset + size - 1);
            if (error) throw error;
            return data ?? [];
          });
          for (const row of rows) {
            const location = router.buildLocation({ to: "/article/$id", params: { id: row.id }, search: () => ({}), hash: "" });
            const path = sitemapPathForLocation(router, location, "/article/$id");
            if (path) entries.push({ path });
          }
        }
        if (!entries.length) return new Response("No public pages included", { status: 404, headers: { "Cache-Control": "no-store" } });
        return new Response(sitemapXML(BASE_URL, entries), { headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
