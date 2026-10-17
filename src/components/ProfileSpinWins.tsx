import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@/lib/query";
import { uiClient } from "@/lib/presentation";
import { readGuestClaim, spinTarget, type SpinAward } from "@/lib/spin";
import { toast } from "sonner";
export function useAttachSpinClaim(userId: string | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    let active = true;
    const c = readGuestClaim();
    if (!userId || !c?.token) return;
    void uiClient.rpc("attach_guest_spin", { _token: c.token }).then((r) => {
      if (active && !r.error && r.data)
        void qc.invalidateQueries({ queryKey: ["my-spin-wins", userId] });
    });
    return () => {
      active = false;
    };
  }, [userId, qc]);
}
export function ProfileSpinWins({ userId, bn }: { userId: string; bn: boolean }) {
  const nav = useNavigate();
  const q = useQuery({
    queryKey: ["my-spin-wins", userId],
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const c = readGuestClaim();
      if (c?.token) await uiClient.rpc("attach_guest_spin", { _token: c.token });
      const r = await uiClient.rpc("my_spin_wins");
      if (r.error) throw r.error;
      return r.data as (SpinAward & { campaign: string; created_at: string })[];
    },
  });
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(bn ? "কুপন কপি হয়েছে" : "Coupon copied");
    } catch {
      toast.info(bn ? "কোডটি লিখে নিন" : "Please note the coupon code");
    }
  };
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{bn ? "স্পিন উইন" : "Spin Win"}</h2>
        <button onClick={() => void q.refetch()} className="rounded-full border px-3 py-2 text-xs">
          {bn ? "রিফ্রেশ" : "Refresh"}
        </button>
      </div>
      <p className="text-sm">
        {bn
          ? "আপনার জেতা পুরস্কার ও কুপন এখানে সংরক্ষিত আছে।"
          : "Your winning rewards and coupons are saved here."}
      </p>
      {q.isPending ? (
        <p role="status">{bn ? "লোড হচ্ছে…" : "Loading…"}</p>
      ) : q.isError ? (
        <p role="alert">
          {bn
            ? "পুরস্কার লোড হয়নি। আবার চেষ্টা করুন।"
            : "Rewards could not be loaded. Please retry."}
        </p>
      ) : !q.data?.length ? (
        <div className="rounded-2xl border bg-white p-6 text-center">
          <span className="text-4xl">🎁</span>
          <p className="mt-3 text-sm">
            {bn
              ? "এখনও কোনো পুরস্কার নেই। লগইনের আগে স্পিন করে থাকলে সেই একই ব্রাউজার/অ্যাপে একবার লগইন করুন—পুরস্কার অ্যাকাউন্টে যুক্ত হবে।"
              : "No rewards yet. If you spun as a guest, sign in once in that same browser/app to save the reward to your account."}
          </p>
        </div>
      ) : (
        q.data.map((w) => {
          const used = !!w.order_code,
            expired = new Date(w.expires_at) <= new Date(),
            valid = !used && !expired;
          return (
            <article key={w.id} className="overflow-hidden rounded-2xl border bg-white p-4">
              <div className="flex items-start gap-3">
                {w.prize.image ? (
                  <img
                    src={w.prize.image}
                    alt=""
                    className="h-24 w-24 shrink-0 rounded-xl bg-stone-50 object-contain"
                  />
                ) : (
                  <span className="grid h-24 w-24 shrink-0 place-items-center rounded-xl bg-primary/5 text-4xl">
                    🎁
                  </span>
                )}
                <div className="min-w-0">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs ${valid ? "bg-primary text-white" : "bg-stone-100 text-black"}`}
                  >
                    {used
                      ? bn
                        ? "ব্যবহৃত"
                        : "Used"
                      : expired
                        ? bn
                          ? "মেয়াদ শেষ"
                          : "Expired"
                        : bn
                          ? "ব্যবহার করুন"
                          : "Available"}
                  </span>
                  <h3 className="mt-2 break-words text-lg font-semibold">
                    {bn ? w.prize.name_bn : w.prize.name_en || w.prize.name_bn}
                  </h3>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">
                {bn ? w.prize.details_bn : w.prize.details_en || w.prize.details_bn}
              </p>
              <div className="mt-3 rounded-xl border border-dashed border-primary bg-primary/5 p-3">
                <span className="text-xs">{bn ? "কুপন কোড" : "Coupon code"}</span>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                  <strong className="break-all text-xl">{w.prize.coupon}</strong>
                  <button
                    onClick={() => void copy(w.prize.coupon)}
                    className="rounded-full border px-3 py-1 text-xs"
                  >
                    {bn ? "কপি" : "Copy"}
                  </button>
                </div>
              </div>
              <div className="mt-3 space-y-1 text-xs">
                <p>
                  {bn ? "ন্যূনতম কেনাকাটা: ৳" : "Minimum purchase: BDT "}
                  {w.prize.minimum.toLocaleString(bn ? "bn-BD" : "en-US")}
                </p>
                <p>
                  {bn ? "ফোন: " : "Phone: "}
                  {w.phone}
                </p>
                <p>
                  {bn ? "মেয়াদ: " : "Expires: "}
                  {new Date(w.expires_at).toLocaleDateString(bn ? "bn-BD" : "en-GB", {
                    timeZone: "Asia/Dhaka",
                  })}
                </p>
                {w.order_code && (
                  <p>
                    {bn ? "অর্ডার: " : "Order: "}
                    {w.order_code}
                  </p>
                )}
              </div>
              {valid && (
                <button
                  onClick={() => {
                    try {
                      sessionStorage.setItem("ecory-spin-selected-coupon", w.prize.coupon);
                    } catch {}
                    void nav({ href: spinTarget(w.prize.link) || "/products" });
                  }}
                  className="mt-4 w-full rounded-full bg-primary px-4 py-3 font-semibold text-white"
                >
                  {bn ? "অফারটি নিন" : "Use this offer"} →
                </button>
              )}
            </article>
          );
        })
      )}
      <p className="text-xs">
        {bn
          ? "Checkout-এর প্রোমো কোড ঘরে কুপন Apply করুন এবং স্পিনে দেওয়া একই নম্বর ব্যবহার করুন।"
          : "Apply your coupon at checkout and use the same phone number entered for the spin."}
      </p>
    </section>
  );
}
