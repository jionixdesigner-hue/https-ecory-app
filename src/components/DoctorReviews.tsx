import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";
import { Star } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
// New additive SQL endpoints; keep generated catalogue types untouched.
const client = supabase as any;
export function useDoctorRating(id?: string) {
  return useQuery({
    queryKey: ["doctor-review-summary", id],
    enabled: !!id,
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await client.rpc("doctor_review_summary", { p_doctor: id });
      if (error) throw error;
      return data as { rating: number | null; count: number };
    },
  });
}
export function DoctorReviews({ id, bn }: { id: string; bn: boolean }) {
  const { user } = useSession(),
    qc = useQueryClient();
  const [stars, setStars] = useState(0),
    [body, setBody] = useState(""),
    [name, setName] = useState(""),
    [busy, setBusy] = useState(false);
  const [page, setPage] = useState(0);
  const reviews = useQuery({
    queryKey: ["doctor-reviews", id, page],
    queryFn: async () => {
      const { data, error } = await client
        .from("doctor_public_reviews")
        .select("*")
        .eq("doctor_id", id)
        .order("created_at", { ascending: false })
        .range(page * 20, page * 20 + 19);
      if (error) throw error;
      return data as {
        id: string;
        reviewer_name: string;
        rating: number;
        body: string;
        created_at: string;
      }[];
    },
  });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || busy) return;
    if (!stars) return void toast.error(bn ? "স্টার নির্বাচন করুন" : "Select a rating");
    setBusy(true);
    try {
      const { error } = await client.rpc("submit_doctor_review", {
        p_doctor: id,
        p_rating: stars,
        p_body: body.trim(),
        p_name: name.trim(),
      });
      if (error) throw error;
      setBody("");
      setStars(0);
      setPage(0);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["doctor-reviews", id] }),
        qc.invalidateQueries({ queryKey: ["doctor-review-summary", id] }),
      ]);
      toast.success(bn ? "রিভিউ সেভ হয়েছে" : "Review saved");
    } catch {
      toast.error(
        bn ? "রিভিউ সেভ হয়নি। আবার চেষ্টা করুন।" : "Could not save review. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="doctor-reviews-section">
      <h3>{bn ? "ব্যবহারকারীদের রিভিউ" : "Customer reviews"}</h3>
      {reviews.isLoading ? (
        <p role="status">{bn ? "লোড হচ্ছে…" : "Loading…"}</p>
      ) : reviews.error ? (
        <p role="alert">{bn ? "রিভিউ লোড হয়নি।" : "Could not load reviews."}</p>
      ) : (
        <>
          {!reviews.data?.length && <p>{bn ? "এখনো কোনো রিভিউ নেই।" : "No reviews yet."}</p>}
          {reviews.data?.map((r) => (
            <article key={r.id} className="doctor-text-review">
              <div>
                <strong>{r.reviewer_name}</strong>
                <time>{new Date(r.created_at).toLocaleDateString(bn ? "bn-BD" : "en-GB")}</time>
              </div>
              <span className="doctor-review-stars" aria-label={`${r.rating}/5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={15} fill={n <= r.rating ? "currentColor" : "none"} />
                ))}
              </span>
              <p>{r.body}</p>
            </article>
          ))}
          <div className="doctor-review-pagination">
            {page > 0 && (
              <button onClick={() => setPage((p) => p - 1)}>{bn ? "আগের" : "Previous"}</button>
            )}
            {reviews.data?.length === 20 && (
              <button onClick={() => setPage((p) => p + 1)}>{bn ? "আরও" : "More"}</button>
            )}
          </div>
        </>
      )}
      <h3>{bn ? "আপনার রিভিউ লিখুন" : "Write a review"}</h3>
      {!user ? (
        <Link to="/profile">{bn ? "রিভিউ দিতে লগইন করুন" : "Sign in to write a review"}</Link>
      ) : (
        <form onSubmit={submit}>
          <p>
            {bn
              ? "প্রতি Doctor-এর জন্য আপনার একটি রিভিউ থাকবে; আবার জমা দিলে সেটি আপডেট হবে।"
              : "One review per doctor. Submitting again updates your review."}
          </p>
          <div
            className="doctor-review-picker"
            role="group"
            aria-label={bn ? "রেটিং নির্বাচন" : "Choose rating"}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                aria-label={`${n} star`}
                aria-pressed={stars === n}
                onClick={() => setStars(n)}
                disabled={busy}
              >
                <Star size={28} fill={n <= stars ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          <label>
            {bn ? "নাম" : "Name"}
            <input
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={busy}
            />
          </label>
          <label>
            {bn ? "আপনার অভিজ্ঞতা" : "Your experience"}
            <textarea
              required
              minLength={3}
              maxLength={2000}
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              disabled={busy}
            />
          </label>
          <button className="doctor-submit-review" disabled={busy}>
            {busy ? (bn ? "সেভ হচ্ছে…" : "Saving…") : bn ? "রিভিউ জমা দিন" : "Submit review"}
          </button>
        </form>
      )}
    </section>
  );
}
