import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "গোপনীয়তা নীতি ও শর্তাবলি — ইকোরি" },
      { name: "description", content: "ইকোরি অ্যাপের গোপনীয়তা নীতি ও অর্ডারের শর্তাবলি।" },
      { property: "og:title", content: "গোপনীয়তা নীতি ও শর্তাবলি — ইকোরি" },
      { property: "og:description", content: "ইকোরি অ্যাপের গোপনীয়তা নীতি ও অর্ডারের শর্তাবলি।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  const { lang } = useStore();
  const bn = lang === "bn";
  const items = bn
    ? [["তথ্য সংগ্রহ", "অর্ডার ও ডেলিভারির জন্য আপনার নাম, মোবাইল নম্বর, ঠিকানা ও ঐচ্ছিক ইমেইল সংরক্ষণ করা হয়।"], ["তথ্যের ব্যবহার", "এই তথ্য শুধু অর্ডার প্রসেস, ডেলিভারি ও সহায়তার জন্য ব্যবহৃত হয়। আমরা আপনার তথ্য বিক্রি করি না।"], ["নিরাপত্তা", "প্রতিটি গ্রাহকের প্রোফাইল, ঠিকানা ও অর্ডার শুধু সেই গ্রাহক দেখতে পারেন।"], ["ডেলিভারি", "ঢাকার ভিতরে ৳৮০, ঢাকার বাইরে ৳১২০ ডেলিভারি চার্জ প্রযোজ্য।"], ["পেমেন্ট", "বিকাশ/নগদ পেমেন্টে সঠিক TrxID দিতে হবে; যাচাইয়ের পর অর্ডার কনফার্ম করা হয়।"]]
    : [["Data collected", "Name, mobile, address and optional email are stored to process and deliver orders."], ["Use of data", "Used only for orders, delivery and support. We never sell your data."], ["Security", "Each customer's profile, addresses and orders are visible only to them."], ["Delivery", "৳80 inside Dhaka, ৳120 outside Dhaka."], ["Payment", "bKash/Nagad orders need a valid TrxID and are confirmed after verification."]];
  return <Shell title={bn ? "গোপনীয়তা নীতি ও শর্তাবলি" : "Privacy & Terms"}>
    <div className="space-y-3">{items.map(([h, b]) => <section key={h} className="rounded-3xl bg-card p-4 shadow-pill"><h2 className="font-extrabold">{h}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{b}</p></section>)}</div>
  </Shell>;
}
