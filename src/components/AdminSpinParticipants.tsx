import { useState } from "react";
import { useQuery } from "@/lib/query";
import { uiClient } from "@/lib/presentation";
type Row = {
  id: string;
  campaign: string;
  name: string;
  phone: string;
  prize: string;
  coupon: string;
  state: string;
  created_at: string;
  expires_at: string;
  order_code: string | null;
  linked: boolean;
};
const states: Record<string, string> = {
  all: "সব",
  available: "অব্যবহৃত",
  used: "ব্যবহৃত",
  expired: "মেয়াদ শেষ",
};
export function AdminSpinParticipants() {
  const [page, setPage] = useState(0),
    [search, setSearch] = useState(""),
    [draft, setDraft] = useState(""),
    [state, setState] = useState("all");
  const q = useQuery({
    queryKey: ["admin-spin-participants", page, search, state],
    refetchInterval: 60000,
    queryFn: async () => {
      const r = await uiClient.rpc("admin_spin_participants", {
        _page: page,
        _search: search,
        _state: state,
      });
      if (r.error) throw r.error;
      return r.data as { total: number; rows: Row[] };
    },
  });
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">স্পিন অংশগ্রহণকারী</h2>
          <p className="mt-1 text-sm">নাম, মোবাইল নম্বর, জেতা পুরস্কার ও কুপনের ব্যবহার</p>
        </div>
        <button
          onClick={() => void q.refetch()}
          disabled={q.isFetching}
          className="rounded-xl border px-4 py-2 text-sm"
        >
          রিফ্রেশ
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(0);
          setSearch(draft.trim());
        }}
        className="flex flex-wrap gap-2"
      >
        <input
          aria-label="নাম / নম্বর / ক্যাম্পেইন খুঁজুন"
          value={draft}
          maxLength={100}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="নাম / নম্বর / ক্যাম্পেইন খুঁজুন"
          className="min-w-0 flex-1 rounded-xl border p-3 text-sm"
        />
        <button className="rounded-xl bg-primary px-4 py-2 text-sm text-white">খুঁজুন</button>
        <select
          aria-label="কুপনের অবস্থা"
          value={state}
          onChange={(e) => {
            setPage(0);
            setState(e.target.value);
          }}
          className="rounded-xl border p-3 text-sm"
        >
          {Object.entries(states).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </form>
      {q.isPending ? (
        <p role="status">অংশগ্রহণকারীর তালিকা লোড হচ্ছে…</p>
      ) : q.isError ? (
        <p role="alert">তালিকা লোড হয়নি। নতুন SQL Run করে আবার চেষ্টা করুন।</p>
      ) : (
        <>
          <p className="text-sm">মোট {q.data?.total.toLocaleString("bn-BD")} জন</p>
          <div className="space-y-3">
            {q.data?.rows.map((r) => (
              <article key={r.id} className="rounded-2xl border bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>{r.name}</strong>
                  <span
                    className={`rounded-full px-3 py-1 text-xs ${r.state === "available" ? "bg-primary text-white" : "bg-stone-100 text-black"}`}
                  >
                    {states[r.state]}
                  </span>
                </div>
                <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                  <a href={"tel:" + r.phone} className="font-semibold">
                    {r.phone}
                  </a>
                  <span>
                    {r.prize} · <strong>{r.coupon}</strong>
                  </span>
                  <span>ক্যাম্পেইন: {r.campaign}</span>
                  <span>{r.linked ? "অ্যাকাউন্টে সংরক্ষিত" : "Guest Spin"}</span>
                  <span>
                    স্পিন:{" "}
                    {new Date(r.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" })}
                  </span>
                  <span>
                    মেয়াদ:{" "}
                    {new Date(r.expires_at).toLocaleDateString("bn-BD", { timeZone: "Asia/Dhaka" })}
                  </span>
                  {r.order_code && <span>অর্ডার: {r.order_code}</span>}
                </div>
              </article>
            ))}
          </div>
          {!q.data?.rows.length && <p>কোনো অংশগ্রহণকারী পাওয়া যায়নি।</p>}
          <div className="flex items-center justify-between gap-3">
            <button
              disabled={page === 0 || q.isFetching}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-xl border px-4 py-2 text-sm disabled:opacity-40"
            >
              আগের পৃষ্ঠা
            </button>
            <span className="text-sm">পৃষ্ঠা {(page + 1).toLocaleString("bn-BD")}</span>
            <button
              disabled={q.isFetching || (page + 1) * 25 >= (q.data?.total || 0)}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border px-4 py-2 text-sm disabled:opacity-40"
            >
              পরের পৃষ্ঠা
            </button>
          </div>
        </>
      )}
    </section>
  );
}
