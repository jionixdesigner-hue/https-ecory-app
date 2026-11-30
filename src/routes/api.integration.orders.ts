import { createFileRoute } from "@tanstack/react-router";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;

function result(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export const Route = createFileRoute("/api/integration/orders")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const expected = process.env["ECORY_ORDER_INTEGRATION_TOKEN"];
        if (!expected || expected.length < 32) return result({ error: "Integration unavailable" }, 503);

        const token = request.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
        if (!token || token.length > 512) return result({ error: "Unauthorized" }, 401);
        const { createHash, timingSafeEqual } = await import("node:crypto");
        const digest = (value: string) => createHash("sha256").update(value).digest();
        if (!timingSafeEqual(digest(token), digest(expected))) return result({ error: "Unauthorized" }, 401);

        const params = new URL(request.url).searchParams;
        const since = params.get("since") ?? new Date(Date.now() - 86_400_000).toISOString();
        const cursor = params.get("cursor");
        const [cursorTime, cursorId, extra] = cursor?.split("/") ?? [];
        const limit = Number(params.get("limit") ?? 50);
        const validTime = (value: string) => timestamp.test(value) && Number.isFinite(Date.parse(value));
        if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !validTime(since) ||
          (cursor !== null && (!cursorTime || !cursorId || extra !== undefined || !validTime(cursorTime) || !uuid.test(cursorId)))) {
          return result({ error: "Invalid since, cursor or limit" }, 400);
        }

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          let orders = supabaseAdmin.from("orders")
            .select("id,code,created_at,customer_name,phone,items,total,payment_method,payment_status,status")
            .gte("created_at", since)
            .order("created_at", { ascending: true })
            .order("id", { ascending: true })
            .limit(limit + 1);
          if (cursorTime && cursorId) {
            orders = orders.or(`created_at.gt.${cursorTime},and(created_at.eq.${cursorTime},id.gt.${cursorId})`);
          }
          const { data, error } = await orders;
          if (error) throw error;
          const rows = data.slice(0, limit);
          const last = rows.at(-1);
          return result({
            orders: rows,
            since,
            has_more: data.length > limit,
            next_cursor: last ? `${last.created_at}/${last.id}` : cursor,
          });
        } catch {
          return result({ error: "Orders unavailable" }, 503);
        }
      },
    },
  },
});
