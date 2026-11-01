import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Star, Send } from "lucide-react";
import { useQuery } from "@/lib/query";
import { uiClient } from "@/lib/presentation";
import { supabase } from "@/integrations/supabase/client";
import { NumberText } from "./NumberText";
import { useStore } from "@/lib/store";
import { toast } from "sonner";
export function ProductCustomerReviews({ productId }: { productId: string }) {
  const { lang } = useStore(),
    bn = lang === "bn",
    qc = useQueryClient();
  const [page, setPage] = useState(0),
    [userId, setUserId] = useState<string | null>(null),
    [name, setName] = useState(""),
    [rating, setRating] = useState(0),
    [body, setBody] = useState(""),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false);
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setUserId(data.session?.user.id || null);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      if (active) setUserId(s?.user.id || null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    setPage(0);
    setName("");
    setRating(0);
    setBody("");
    setDirty(false);
  }, [productId, userId]);
  const reviews = useQuery({
    queryKey: ["product-customer-reviews", productId, page],
    refetchInterval: 60000,
    queryFn: async () => {
      const r = await uiClient.rpc("product_customer_reviews", {
        _product_id: productId,
        _page: page,
      });
      if (r.error) throw r.error;
      return r.data as {
        total: number;
        rows: { id: string; name: string; rating: number; body: string; created_at: string }[];
      };
    },
  });
  const mine = useQuery({
    queryKey: ["my-product-review", productId, userId],
    enabled: !!userId,
    queryFn: async () => {
      const r = await uiClient.rpc("my_product_review", { _product_id: productId });
      if (r.error) throw r.error;
      return r.data as { name: string; rating: number; body: string; hidden: boolean } | null;
    },
  });
  useEffect(() => {
    if (mine.data && !dirty) {
      setName(mine.data.name);
      setRating(mine.data.rating);
      setBody(mine.data.body);
    }
  }, [mine.data, dirty]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || busy) return;
    setBusy(true);
    try {
      const r = await uiClient.rpc("submit_product_review", {
        _product_id: productId,
        _name: name.trim(),
        _rating: rating,
        _body: body.trim(),
      });
      if (r.error) throw r.error;
      setDirty(false);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["product-customer-reviews", productId] }),
        qc.invalidateQueries({ queryKey: ["review-ratings"] }),
        qc.invalidateQueries({ queryKey: ["my-product-review", productId] }),
        qc.invalidateQueries({ queryKey: ["admin-customer-reviews"] }),
      ]);
      toast.success(bn ? "আপনার রিভিউ সেভ হয়েছে" : "Your review has been saved");
    } catch (e) {
      const m = (e as Error).message;
      toast.error(
        m.includes("PLEASE_WAIT")
          ? bn
            ? "আবার জমা দেওয়ার আগে ৩০ সেকেন্ড অপেক্ষা করুন"
            : "Please wait 30 seconds before submitting again"
          : bn
            ? "রিভিউ সেভ হয়নি। আবার চেষ্টা করুন।"
            : "Could not save your review. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="ecory-customer-reviews">
      <h3>{bn ? "গ্রাহকদের রিভিউ" : "Customer reviews"}</h3>
      {reviews.isPending ? (
        <p role="status">{bn ? "রিভিউ লোড হচ্ছে…" : "Loading reviews…"}</p>
      ) : reviews.isError ? (
        <p role="alert">
          {bn ? "রিভিউ লোড হয়নি।" : "Reviews could not be loaded."}{" "}
          <button type="button" onClick={() => void reviews.refetch()}>
            {bn ? "আবার চেষ্টা করুন" : "Retry"}
          </button>
        </p>
      ) : !reviews.data?.rows.length ? (
        <p>{bn ? "এখনও কোনো গ্রাহক রিভিউ দেননি।" : "No customer reviews yet."}</p>
      ) : (
        reviews.data.rows.map((r) => (
          <article key={r.id} className="ecory-text-review">
            <div className="ecory-review-author">
              <span className="ecory-review-avatar" aria-hidden>
                {Array.from(r.name)[0]}
              </span>
              <div>
                <p>{r.name}</p>
                <div className="ecory-review-meta">
                  <span aria-label={`${r.rating}/5`} className="ecory-stars">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} size={15} fill={n <= r.rating ? "currentColor" : "none"} />
                    ))}
                  </span>
                  <time dateTime={r.created_at}>
                    {new Date(r.created_at).toLocaleDateString(bn ? "bn-BD" : "en-GB", {
                      timeZone: "Asia/Dhaka",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                </div>
              </div>
            </div>
            <p className="ecory-review-copy">
              <NumberText value={r.body} />
            </p>
          </article>
        ))
      )}
      {(reviews.data?.total || 0) > 20 && (
        <div className="ecory-review-pagination">
          <button disabled={!page || reviews.isFetching} onClick={() => setPage((p) => p - 1)}>
            {bn ? "আগের" : "Previous"}
          </button>
          <span>
            <NumberText value={bn ? (page + 1).toLocaleString("bn-BD") : page + 1} />
          </span>
          <button
            disabled={reviews.isFetching || (page + 1) * 20 >= (reviews.data?.total || 0)}
            onClick={() => setPage((p) => p + 1)}
          >
            {bn ? "পরের" : "Next"}
          </button>
        </div>
      )}
      <form onSubmit={submit} className="ecory-write-review">
        <h3>
          {mine.data
            ? bn
              ? "আপনার রিভিউ পরিবর্তন করুন"
              : "Edit your review"
            : bn
              ? "রিভিউ লিখুন"
              : "Write a review"}
        </h3>
        {!userId ? (
          <p>
            <Link to="/profile">{bn ? "রিভিউ দিতে লগইন করুন" : "Log in to write a review"}</Link>
          </p>
        ) : (
          <>
            {mine.data?.hidden && (
              <p>
                {bn
                  ? "আপনার রিভিউ বর্তমানে লুকানো আছে। পরিবর্তন করলেও admin অনুমতি ছাড়া প্রকাশ হবে না।"
                  : "Your review is hidden. Editing will not republish it."}
              </p>
            )}
            <fieldset disabled={busy}>
              <legend>{bn ? "আপনার রেটিং" : "Your rating"}</legend>
              <div
                className="ecory-rating-input"
                role="radiogroup"
                aria-label={bn ? "স্টার নির্বাচন করুন" : "Select stars"}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} ${bn ? "স্টার" : "stars"}`}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                        e.preventDefault();
                        setDirty(true);
                        setRating(Math.min(5, rating + 1));
                      }
                      if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                        e.preventDefault();
                        setDirty(true);
                        setRating(Math.max(1, rating - 1));
                      }
                    }}
                    onClick={() => {
                      setDirty(true);
                      setRating(n);
                    }}
                  >
                    <Star fill={n <= rating ? "currentColor" : "none"} size={29} />
                  </button>
                ))}
              </div>
              <label>
                {bn ? "আপনার নাম" : "Your name"}
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setDirty(true);
                    setName(e.target.value);
                  }}
                />
              </label>
              <label>
                {bn ? "এই পণ্য সম্পর্কে আপনার অভিজ্ঞতা" : "Your experience with this product"}
                <textarea
                  required
                  minLength={3}
                  maxLength={2000}
                  rows={4}
                  value={body}
                  onChange={(e) => {
                    setDirty(true);
                    setBody(e.target.value);
                  }}
                  placeholder={
                    bn ? "আপনার অভিজ্ঞতা লিখুন…" : "Share your thoughts about this product…"
                  }
                />
              </label>
              <button
                className="ecory-action-primary ecory-review-submit"
                type="submit"
                disabled={busy || !rating}
              >
                <Send size={16} />
                {busy ? (bn ? "সেভ হচ্ছে…" : "Saving…") : bn ? "রিভিউ জমা দিন" : "Submit review"}
              </button>
            </fieldset>
          </>
        )}
      </form>
    </section>
  );
}
