import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  ShoppingBag,
  Menu,
  Heart,
  User,
  Home,
  ShoppingCart,
  ArrowUpRight,
  ChevronLeft,
  X,
  Plus,
  Minus,
  Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ecory — ন্যাচারাল সাপ্লিমেন্ট স্টোর" },
      {
        name: "description",
        content:
          "Ecory — খাঁটি ও প্রাকৃতিক সাপ্লিমেন্ট, হানি, হারবাল টি ও নেচারাল প্রোডাক্টের অনলাইন স্টোর।",
      },
      { property: "og:title", content: "Ecory — ন্যাচারাল সাপ্লিমেন্ট স্টোর" },
      {
        property: "og:description",
        content:
          "খাঁটি ও প্রাকৃতিক সাপ্লিমেন্ট, হানি, হারবাল টি ও নেচারাল প্রোডাক্টের অনলাইন স্টোর।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EcoryApp,
});

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  image: string;
  description: string;
};

// ecorybd.com থেকে নেওয়া প্রোডাক্ট — পরে ইউজার চাইলে বদলানো যাবে
const PRODUCTS: Product[] = [
  {
    id: 1,
    name: "ইকোরি হানি কম্বো",
    category: "Honey",
    price: 1390,
    oldPrice: 1990,
    image:
      "https://ecorybd.com/wp-content/uploads/2026/01/Honey-web-7-300x300.jpg",
    description:
      "খাঁটি প্রাকৃতিক মধুর কম্বো প্যাক — রোজকার এনার্জি আর ইমিউনিটির জন্য।",
  },
  {
    id: 2,
    name: "রোজেলা টি (Rosella Tea)",
    category: "Tea",
    price: 590,
    oldPrice: 690,
    image:
      "https://ecorybd.com/wp-content/uploads/2025/12/Roselle-Tea-100gm-1-300x300.jpg",
    description:
      "রোজেলা ফুলের তৈরি হারবাল টি — রক্তচাপ ও ওজন নিয়ন্ত্রণে সহায়ক।",
  },
  {
    id: 3,
    name: "ফ্লাওয়ার টি বক্স (Flower Tea Box)",
    category: "Tea",
    price: 990,
    oldPrice: 1470,
    image:
      "https://ecorybd.com/wp-content/uploads/2025/11/Flower-Tea-Combo-7-low-300x300.jpg",
    description:
      "বিভিন্ন ফুলের টির কম্বো বক্স — মন শান্ত রাখার প্রাকৃতিক পানীয়।",
  },
  {
    id: 4,
    name: "শরবতে বারাকাহ (Sherbet-e Barakah)",
    category: "Drink",
    price: 690,
    image:
      "https://ecorybd.com/wp-content/uploads/2026/02/SB-5-300x300.jpg",
    description:
      "প্রাকৃতিক উপাদানে তৈরি ঐতিহ্যবাহী শরবত — গরমে সতেজতা ফিরিয়ে দেয়।",
  },
  {
    id: 5,
    name: "Sesamum Massage Oil",
    category: "Oil",
    price: 390,
    image:
      "https://ecorybd.com/wp-content/uploads/2026/05/SMO-1-1-300x300.jpg",
    description:
      "তিল তেলের ম্যাসাজ অয়েল — ব্যথা উপশম ও শরীর পরিচর্যার জন্য।",
  },
  {
    id: 6,
    name: "বড়ই পাতা মিক্স (Barai Pata Mix)",
    category: "Powder",
    price: 590,
    image:
      "https://ecorybd.com/wp-content/uploads/2025/12/BPM-1-300x300.jpg",
    description:
      "বড়ই পাতার প্রাকৃতিক মিক্স — হজমশক্তি ও শরীর ঠান্ডা রাখতে সহায়ক।",
  },
];

const FEATURED_PRODUCT: Product =
  PRODUCTS[0] ??
  ({
    id: 0,
    name: "Ecory",
    category: "Honey",
    price: 0,
    image: "",
    description: "",
  } as Product);

const CATEGORIES = ["Honey", "Tea", "Oil", "Powder", "Drink"];

// Health Tips — এখন ডেমো টিপস, ইউজার পরে নিজের টিপস দিলে বদলে যাবে
const HEALTH_TIPS: { title: string; body: string }[] = [
  {
    title: "সকালে খালি পেটে মধু",
    body: "এক গ্লাস হালকা গরম পানিতে ১ চামচ খাঁটি মধু মিশিয়ে খেলে হজমশক্তি ভালো থাকে ও এনার্জি ফিরে পাবেন।",
  },
  {
    title: "রোজেলা টি কখন খাবেন",
    body: "দিনে ১–২ কাপ রোজেলা টি, খাবারের ৩০ মিনিট আগে খেলে উপকার বেশি পাবেন। খুব বেশি টক লাগলে সামান্য মধু মেশাতে পারেন।",
  },
  {
    title: "ম্যাসাজ অয়েলের নিয়ম",
    body: "ঘুমানোর ৩০–৪০ মিনিট আগে হালকা গরম তিল তেলে হাঁটু ও কোমর ম্যাসাজ করুন — ব্যথা উপশমে দ্রুত কাজ করে।",
  },
];

function BDT(n: number) {
  return `৳ ${n.toLocaleString("en-IN")}`;
}

function EcoryApp() {
  const [view, setView] = useState<{ name: "home" } | { name: "details"; product: Product }>({
    name: "home",
  });
  const [tipsOpen, setTipsOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [liked, setLiked] = useState<number[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [qty, setQty] = useState(1);

  const filtered = useMemo(() => {
    return PRODUCTS.filter((p) => {
      const matchCat = !activeCategory || p.category === activeCategory;
      const matchQuery = !query || p.name.toLowerCase().includes(query.toLowerCase());
      return matchCat && matchQuery;
    });
  }, [activeCategory, query]);

  const toggleLike = (id: number) =>
    setLiked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const openDetails = (product: Product) => {
    setQty(1);
    setView({ name: "details", product });
  };

  return (
    <div className="flex min-h-screen justify-center bg-background">
      <div className="relative flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-background md:my-6 md:h-[calc(100dvh-3rem)] md:rounded-4xl md:shadow-soft">
        {view.name === "home" ? (
          <HomeScreen
            products={filtered}
            liked={liked}
            cartCount={cartCount}
            activeCategory={activeCategory}
            query={query}
            onQuery={setQuery}
            onCategory={setActiveCategory}
            onLike={toggleLike}
            onOpen={openDetails}
            onTips={() => setTipsOpen(true)}
          />
        ) : (
          <DetailsScreen
            product={view.product}
            qty={qty}
            liked={liked.includes(view.product.id)}
            onBack={() => setView({ name: "home" })}
            onQty={setQty}
            onLike={() => toggleLike(view.product.id)}
            onAdd={() => setCartCount((c) => c + qty)}
          />
        )}

        {/* Bottom nav */}
        <nav className="sticky bottom-0 z-20 bg-background px-4 pb-4 pt-2">
          <div className="flex items-center justify-between rounded-full bg-card px-3 py-2.5 shadow-pill">
            <button
              className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
              onClick={() => setView({ name: "home" })}
            >
              <Home className="h-4 w-4" /> হোম
            </button>
            <button className="rounded-full p-2.5 text-foreground transition hover:bg-muted">
              <ShoppingCart className="h-5 w-5" />
            </button>
            <button className="relative rounded-full p-2.5 text-foreground transition hover:bg-muted">
              <Heart className="h-5 w-5" />
              {liked.length > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-primary" />
              )}
            </button>
            <button className="rounded-full p-2.5 text-foreground transition hover:bg-muted">
              <User className="h-5 w-5" />
            </button>
          </div>
        </nav>

        {/* Cart badge */}
        {cartCount > 0 && (
          <div className="pointer-events-none absolute right-5 top-4 z-30 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs font-bold text-background">
            {cartCount}
          </div>
        )}

        {/* Health Tips sheet */}
        {tipsOpen && (
          <div className="absolute inset-0 z-40 flex items-end bg-ink/40 backdrop-blur-[2px]">
            <div className="max-h-[70%] w-full overflow-y-auto rounded-t-4xl bg-card p-6 pb-8">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-xl font-bold text-card-foreground">
                  <Heart className="h-5 w-5 fill-primary text-primary" /> হেলথ টিপস
                </h2>
                <button
                  onClick={() => setTipsOpen(false)}
                  className="rounded-full bg-muted p-2 text-muted-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-3">
                {HEALTH_TIPS.map((tip) => (
                  <div
                    key={tip.title}
                    className="rounded-2xl bg-primary-soft/60 p-4"
                  >
                    <p className="font-semibold text-accent-foreground">{tip.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {tip.body}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-center text-xs text-muted-foreground">
                * এগুলো সাধারণ পরামর্শ — গুরুতর সমস্যায় অবশ্যই ডাক্তারের পরামর্শ নিন।
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function HomeScreen(props: {
  products: Product[];
  liked: number[];
  cartCount: number;
  activeCategory: string | null;
  query: string;
  onQuery: (q: string) => void;
  onCategory: (c: string | null) => void;
  onLike: (id: number) => void;
  onOpen: (p: Product) => void;
  onTips: () => void;
}) {
  const { products, liked, activeCategory, query, onQuery, onCategory, onLike, onOpen, onTips } = props;
  return (
    <div className="flex-1 overflow-y-auto px-5 pb-4 pt-5">
      {/* Header */}
      <header className="flex items-center justify-between">
        <button className="rounded-full bg-card p-3.5 shadow-pill" aria-label="মেনু">
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-lg font-extrabold tracking-tight text-foreground">
          Ecory<span className="text-primary">.</span>
        </span>
        <button className="relative rounded-full bg-card p-3.5 shadow-pill" aria-label="ব্যাগ">
          <ShoppingBag className="h-5 w-5" />
          {props.cartCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {props.cartCount}
            </span>
          )}
        </button>
      </header>

      {/* Search */}
      <div className="mt-5 flex items-center gap-2 rounded-full bg-card py-3 pl-5 pr-3 shadow-pill">
        <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="আপনি কী খুঁজছেন?"
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
        <button className="rounded-full bg-muted p-2.5" aria-label="ফিল্টার">
          <SlidersHorizontal className="h-4 w-4 text-foreground" />
        </button>
      </div>

      {/* Promo banner */}
      <section className="relative mt-5 overflow-hidden rounded-3xl bg-banner p-5">
        <div className="relative z-10 max-w-[60%]">
          <span className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-[11px] font-medium text-background">
            <Sparkles className="h-3 w-3" /> লিমিটেড অফার
          </span>
          <h2 className="mt-3 text-xl font-extrabold leading-snug text-primary-foreground">
            প্রথম কেনাকাটায় বিশেষ ছাড়!
          </h2>
          <button
            onClick={() => onOpen(FEATURED_PRODUCT)}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-background transition hover:opacity-90"
          >
            কিনুন <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
        <img
          src={FEATURED_PRODUCT.image}
          alt="Ecory Honey Combo"
          loading="lazy"
          width={300}
          height={300}
          className="absolute -bottom-2 -right-3 h-40 w-40 rotate-6 rounded-2xl bg-card object-cover shadow-soft"
        />
        <div className="relative z-10 mt-6 flex justify-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground/70" />
          <span className="h-1.5 w-5 rounded-full bg-primary-foreground" />
          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground/70" />
        </div>
      </section>

      {/* Categories */}
      <div className="mt-6 flex items-center justify-between">
        <h3 className="text-base font-bold text-foreground">ক্যাটাগরি</h3>
        <button
          onClick={() => onCategory(null)}
          className="text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          সব দেখুন
        </button>
      </div>
      <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => {
          const active = activeCategory === c;
          return (
            <button
              key={c}
              onClick={() => onCategory(active ? null : c)}
              className={`shrink-0 rounded-2xl px-5 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-primary text-primary-foreground shadow-pill"
                  : "bg-card text-foreground shadow-pill hover:bg-muted"
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      {/* Health Tips button */}
      <button
        onClick={onTips}
        className="mt-5 flex w-full items-center justify-between rounded-3xl bg-card p-4 text-left shadow-pill transition hover:bg-muted"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary">
            <Heart className="h-5 w-5 fill-primary-foreground text-primary-foreground" />
          </span>
          <span>
            <span className="block font-bold text-foreground">হেলথ টিপস</span>
            <span className="block text-xs text-muted-foreground">
              প্রাকৃতিক স্বাস্থ্যকর অভ্যাসের টিপস দেখুন
            </span>
          </span>
        </span>
        <ArrowUpRight className="h-5 w-5 text-primary" />
      </button>

      {/* New Arrival */}
      <div className="mt-6 flex items-center justify-between">
        <h3 className="text-base font-bold text-foreground">নতুন প্রোডাক্ট</h3>
        <button className="text-sm font-medium text-primary">সব দেখুন</button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3.5 pb-2">
        {products.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            liked={liked.includes(p.id)}
            onLike={() => onLike(p.id)}
            onOpen={() => onOpen(p)}
          />
        ))}
        {products.length === 0 && (
          <p className="col-span-2 py-10 text-center text-sm text-muted-foreground">
            কোনো প্রোডাক্ট পাওয়া যায়নি
          </p>
        )}
      </div>
    </div>
  );
}

function ProductCard({
  product,
  liked,
  onLike,
  onOpen,
}: {
  product: Product;
  liked: boolean;
  onLike: () => void;
  onOpen: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-3xl bg-card shadow-pill">
      <button
        onClick={onOpen}
        className="relative block h-40 w-full overflow-hidden bg-muted"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          width={300}
          height={300}
          className="h-full w-full object-cover"
        />
      </button>
      <div className="p-3.5">
        <button
          onClick={onLike}
          aria-label="পছন্দ"
          className="absolute -mt-14 ml-[calc(100%-2.6rem)] flex h-9 w-9 items-center justify-center rounded-full bg-card/90 shadow-pill"
        >
          <Heart
            className={`h-4 w-4 ${liked ? "fill-primary text-primary" : "text-foreground"}`}
          />
        </button>
        <p
          onClick={onOpen}
          className="line-clamp-2 min-h-[2.6rem] cursor-pointer text-sm font-semibold leading-snug text-foreground"
        >
          {product.name}
        </p>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-sm font-bold text-foreground">{BDT(product.price)}</span>
          {product.oldPrice && (
            <span className="text-xs text-muted-foreground line-through">
              {BDT(product.oldPrice)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailsScreen({
  product,
  qty,
  liked,
  onBack,
  onQty,
  onLike,
  onAdd,
}: {
  product: Product;
  qty: number;
  liked: boolean;
  onBack: () => void;
  onQty: (n: number) => void;
  onLike: () => void;
  onAdd: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <header className="flex items-center justify-between px-5 pt-5">
        <button onClick={onBack} className="rounded-full bg-card p-3.5 shadow-pill" aria-label="ফিরে যান">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="font-bold text-foreground">ডিটেইলস</span>
        <button className="rounded-full bg-card p-3.5 shadow-pill" aria-label="ব্যাগ">
          <ShoppingBag className="h-5 w-5" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-6">
        <div className="mt-4 overflow-hidden rounded-3xl bg-card shadow-pill">
          <img
            src={product.image}
            alt={product.name}
            width={300}
            height={300}
            className="h-72 w-full object-cover"
          />
        </div>

        <div className="mt-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">{product.category}</p>
            <h2 className="mt-1 text-xl font-extrabold leading-snug text-foreground">
              {product.name}
            </h2>
          </div>
          <button
            onClick={onLike}
            aria-label="পছন্দ"
            className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card shadow-pill"
          >
            <Heart className={`h-5 w-5 ${liked ? "fill-primary text-primary" : "text-foreground"}`} />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {product.description}
        </p>

        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">পরিমাণ</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => onQty(Math.max(1, qty - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-card shadow-pill"
              aria-label="কমান"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-8 text-center text-base font-bold text-foreground">{qty}</span>
            <button
              onClick={() => onQty(qty + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-card shadow-pill"
              aria-label="বাড়ান"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 flex items-center justify-between bg-background px-5 pb-3 pt-3">
        <div>
          <p className="text-xs text-muted-foreground">সর্বমোট মূল্য</p>
          <p className="text-xl font-extrabold text-foreground">{BDT(product.price * qty)}</p>
        </div>
        <button
          onClick={onAdd}
          className="flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-pill transition hover:opacity-90"
        >
          <ShoppingCart className="h-4 w-4" /> কার্টে যোগ করুন
        </button>
      </div>
    </div>
  );
}
