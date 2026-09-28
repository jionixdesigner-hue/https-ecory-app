import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Product = Tables<"products">;
export type Lang = "bn" | "en";

const DICT = {
  home: ["হোম", "Home"],
  search: ["আপনি কী খুঁজছেন?", "What are you looking for?"],
  categories: ["ক্যাটাগরি", "Categories"],
  seeAll: ["সব দেখুন", "See all"],
  products: ["প্রোডাক্ট", "Products"],
  buy: ["কিনুন", "Shop now"],
  healthTips: ["হেলথ টিপস", "Health Tips"],
  healthTipsSub: ["প্রাকৃতিক স্বাস্থ্যকর অভ্যাস", "Natural healthy habits"],
  articles: ["আর্টিকেল", "Articles"],
  reviews: ["রিভিউ", "Reviews"],
  reviewsSub: ["গ্রাহকদের ছবি ও ভিডিও", "Customer photos & videos"],
  doctor: ["ডাক্তারের পরামর্শ", "Talk to Doctor"],
  doctorSub: ["সরাসরি কথা বলে সমাধান নিন", "Get direct consultation"],
  certs: ["সার্টিফিকেশন ও BSTI", "Certifications & BSTI"],
  certsSub: ["আমাদের মান ও অনুমোদন", "Our quality approvals"],
  track: ["অর্ডার ট্র্যাক", "Track Order"],
  cart: ["কার্ট", "Cart"],
  addToCart: ["কার্টে যোগ করুন", "Add to cart"],
  added: ["কার্টে যোগ হয়েছে", "Added to cart"],
  emptyCart: ["কার্ট খালি", "Your cart is empty"],
  checkout: ["অর্ডার করুন", "Place order"],
  name: ["আপনার নাম", "Your name"],
  phone: ["মোবাইল নম্বর", "Mobile number"],
  address: ["পূর্ণ ঠিকানা", "Full address"],
  note: ["নোট (ঐচ্ছিক)", "Note (optional)"],
  area: ["ডেলিভারি এলাকা", "Delivery area"],
  dhaka: ["ঢাকার ভিতরে (৳৮০)", "Inside Dhaka (৳80)"],
  outside: ["ঢাকার বাইরে (৳১২০)", "Outside Dhaka (৳120)"],
  payment: ["পেমেন্ট পদ্ধতি", "Payment method"],
  cod: ["ক্যাশ অন ডেলিভারি", "Cash on delivery"],
  bkash: ["বিকাশ", "bKash"],
  nagad: ["নগদ", "Nagad"],
  online: ["অনলাইন পেমেন্ট", "Online payment"],
  sendMoney: ["এই নম্বরে Send Money করে TrxID দিন:", "Send money to this number and enter TrxID:"],
  trx: ["ট্রানজেকশন আইডি (TrxID)", "Transaction ID (TrxID)"],
  subtotal: ["সাবটোটাল", "Subtotal"],
  delivery: ["ডেলিভারি চার্জ", "Delivery charge"],
  total: ["সর্বমোট", "Total"],
  orderDone: ["অর্ডার সফল হয়েছে!", "Order placed!"],
  orderCode: ["আপনার অর্ডার কোড", "Your order code"],
  orderCode2: ["অর্ডার কোড", "Order code"],
  trackBtn: ["ট্র্যাক করুন", "Track"],
  notFound: ["অর্ডার পাওয়া যায়নি", "Order not found"],
  call: ["কল করুন", "Call"],
  whatsapp: ["WhatsApp", "WhatsApp"],
  support: ["সাপোর্ট", "Support"],
  back: ["ফিরে যান", "Back"],
  experience: ["অভিজ্ঞতা", "Experience"],
  schedule: ["সময়", "Schedule"],
  certNo: ["নম্বর", "No."],
  disclaimer: ["* সাধারণ পরামর্শ — গুরুতর সমস্যায় ডাক্তারের পরামর্শ নিন।", "* General advice — consult a doctor for serious issues."],
  pending: ["অপেক্ষমাণ", "Pending"],
  confirmed: ["কনফার্মড", "Confirmed"],
  shipped: ["পাঠানো হয়েছে", "Shipped"],
  delivered: ["ডেলিভারি হয়েছে", "Delivered"],
  cancelled: ["বাতিল", "Cancelled"],
  required: ["সব তথ্য দিন", "Please fill all fields"],
  more: ["আরও", "More"],
  all: ["সব", "All"],
} as const;
export type DictKey = keyof typeof DICT;

export const CATEGORIES = [
  { key: "natural", bn: "ন্যাচারাল", en: "Natural" },
  { key: "energy", bn: "এনার্জি", en: "Energy" },
  { key: "lungs", bn: "ফুসফুস", en: "Lungs" },
  { key: "heart", bn: "হার্ট", en: "Heart" },
  { key: "joint", bn: "জয়েন্ট", en: "Joints" },
  { key: "stomach", bn: "পেট ও হজম", en: "Digestion" },
] as const;

type CartItem = { id: string; qty: number };
type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: DictKey) => string;
  cart: CartItem[];
  add: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
};
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("bn");
  const [cart, setCart] = useState<CartItem[]>([]);
  useEffect(() => {
    const l = localStorage.getItem("ecory-lang");
    if (l === "en") setLangState("en");
    try {
      setCart(JSON.parse(localStorage.getItem("ecory-cart") || "[]"));
    } catch {}
  }, []);
  const save = (c: CartItem[]) => {
    setCart(c);
    localStorage.setItem("ecory-cart", JSON.stringify(c));
  };
  const value: Ctx = {
    lang,
    setLang: (l) => {
      setLangState(l);
      localStorage.setItem("ecory-lang", l);
    },
    t: (k) => DICT[k][lang === "bn" ? 0 : 1],
    cart,
    add: (id, qty = 1) => {
      const ex = cart.find((c) => c.id === id);
      save(ex ? cart.map((c) => (c.id === id ? { ...c, qty: c.qty + qty } : c)) : [...cart, { id, qty }]);
    },
    setQty: (id, qty) => save(qty <= 0 ? cart.filter((c) => c.id !== id) : cart.map((c) => (c.id === id ? { ...c, qty } : c))),
    clear: () => save([]),
  };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("StoreProvider missing");
  return c;
}

export function pick<T extends Record<string, unknown>>(row: T, field: string, lang: Lang): string {
  const v = row[`${field}_${lang}`] as string | undefined;
  return v || (row[`${field}_bn`] as string) || "";
}

export const BDT = (n: number) => `৳ ${n.toLocaleString("en-IN")}`;

export function useProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("active", true).order("sort");
      if (error) throw error;
      return data;
    },
  });
}
export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}
export function useTable<T extends "posts" | "reviews" | "doctors" | "certifications">(table: T) {
  return useQuery({
    queryKey: [table],
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data as Tables<T>[];
    },
  });
}
