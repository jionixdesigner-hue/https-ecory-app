import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useSession } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { uiClient } from "@/lib/presentation";
import { spinCampaign, spinTarget, type SpinConfig, type SpinAward } from "@/lib/spin";
import { toast } from "sonner";
function Wheel({ config, angle, bn }: { config: SpinConfig; angle: number; bn: boolean }) {
  const n = config.prizes.length,
    step = 360 / n;
  const point = (a: number, r: number): [number, number] => [
    200 + r * Math.cos((a * Math.PI) / 180),
    200 + r * Math.sin((a * Math.PI) / 180),
  ];
  return (
    <div className="ecory-spin-wheel-wrap">
      <span className="ecory-spin-pointer" />
      <svg
        viewBox="0 0 400 400"
        className="ecory-spin-wheel"
        style={{ transform: `rotate(${angle}deg)` }}
        aria-hidden="true"
      >
        <circle cx="200" cy="200" r="198" fill="#e6c979" />
        {config.prizes.map((p, i) => {
          const a = -90 + i * step,
            b = a + step,
            mid = a + step / 2,
            start = point(a, 184),
            end = point(b, 184),
            img = point(mid, 112),
            txt = point(mid, 155);
          return (
            <g key={p.id}>
              <path
                d={`M200 200 L${start.join(" ")} A184 184 0 ${step > 180 ? 1 : 0} 1 ${end.join(" ")} Z`}
                fill={i % 2 ? "#fffaf0" : "var(--spin-green)"}
                stroke="#fff"
                strokeWidth="2"
              />
              {p.image && (
                <image
                  href={p.image}
                  x={img[0] - 21}
                  y={img[1] - 21}
                  width="42"
                  height="42"
                  preserveAspectRatio="xMidYMid meet"
                />
              )}
              <text
                x={txt[0]}
                y={txt[1]}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(${mid + 90} ${txt.join(" ")})`}
                fill={i % 2 ? "#174f35" : "#fff"}
                fontSize="12"
                fontWeight="600"
              >
                {(bn ? p.name_bn : p.name_en || p.name_bn).slice(0, 19)}
              </text>
            </g>
          );
        })}
        <circle cx="200" cy="200" r="46" fill="white" stroke="#d9bf75" strokeWidth="5" />
        {config.logo ? (
          <image
            href={config.logo}
            x="166"
            y="166"
            width="68"
            height="68"
            preserveAspectRatio="xMidYMid meet"
          />
        ) : (
          <text x="200" y="206" textAnchor="middle" fill="#174f35" fontSize="18" fontWeight="700">
            ECORY
          </text>
        )}
      </svg>
    </div>
  );
}
export function EntryOffer() {
  const { user } = useSession(),
    { lang } = useStore(),
    bn = lang === "bn",
    nav = useNavigate();
  const [c, setC] = useState<SpinConfig | null>(null),
    [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [angle, setAngle] = useState(0),
    [won, setWon] = useState<SpinAward | null>(null);
  const mounted = useRef(true),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    lock = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    let active = true;
    setOpen(false);
    setWon(null);
    setAngle(0);
    void spinCampaign()
      .then(async (cfg) => {
        if (!active || !cfg.enabled || cfg.prizes.length < 2) return;
        setC(cfg);
        const key = "ecory-spin-seen:" + cfg.campaign + ":" + (user?.id || "guest");
        try {
          if (sessionStorage.getItem(key)) return;
        } catch {}
        if (user) {
          const r = await uiClient
            .from("spin_awards")
            .select("*")
            .eq("user_id", user.id)
            .eq("campaign", cfg.campaign)
            .maybeSingle();
          if (!active) return;
          if (r.data) {
            if (r.data.order_code || new Date(r.data.expires_at) <= new Date()) return;
            setWon(r.data as SpinAward);
          }
        }
        if (active) setOpen(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);
  function close() {
    if (lock.current) return;
    setOpen(false);
    try {
      sessionStorage.setItem("ecory-spin-seen:" + c?.campaign + ":" + (user?.id || "guest"), "1");
    } catch {}
    if (won) {
      const target = spinTarget(won.prize.link) || "/products";
      void nav({ href: target });
    }
  }
  async function spin() {
    if (lock.current) return;
    if (!user) {
      setOpen(false);
      void nav({ to: "/profile" });
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const r = await uiClient.rpc("draw_spin");
      if (r.error) throw r.error;
      const a = r.data as SpinAward;
      const index = c!.prizes.findIndex((p) => p.id === a.prize.id);
      if (index < 0) {
        setWon(a);
        lock.current = false;
        setBusy(false);
        return;
      }
      setAngle(1800 + 360 - (index + 0.5) * (360 / c!.prizes.length));
      timer.current = setTimeout(() => {
        if (mounted.current) {
          setWon(a);
          setBusy(false);
          lock.current = false;
        }
      }, 5300);
    } catch {
      lock.current = false;
      setBusy(false);
      toast.error(
        bn ? "স্পিন হয়নি। সংযোগ যাচাই করে আবার চেষ্টা করুন।" : "Unable to spin. Please retry.",
      );
    }
  }
  if (!c) return null;
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        onEscapeKeyDown={(e) => {
          if (busy) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (busy) e.preventDefault();
        }}
        className={`ecory-spin-modal ${won ? "is-winner" : ""} ${busy ? "is-spinning" : ""}`}
      >
        {won ? (
          <>
            <div className="ecory-spin-confetti" aria-hidden="true">
              {Array.from({ length: 64 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: `${(i * 37) % 100}%`,
                    background: ["#e4bd64", "#fff", "#69ae65", "#d97782", "#69bccc"][i % 5],
                    animationDelay: `${(i % 11) * -0.31}s`,
                    animationDuration: `${2.7 + (i % 5) * 0.33}s`,
                    transform: `rotate(${i * 29}deg)`,
                  }}
                />
              ))}
            </div>
            <span className="ecory-spin-kicker">ECORY · SPIN & WIN</span>
            <DialogTitle className="text-center text-3xl font-semibold">
              {bn ? "অভিনন্দন! আপনি জিতেছেন" : "Congratulations! You won"}
            </DialogTitle>
            <div className="ecory-spin-reward">
              {won.prize.image ? (
                <img src={won.prize.image} alt="" className="mx-auto h-40 w-full object-contain" />
              ) : (
                <span className="block text-center text-6xl">🎁</span>
              )}
              <h3 className="mt-4 text-center text-2xl font-semibold">
                {bn ? won.prize.name_bn : won.prize.name_en || won.prize.name_bn}
              </h3>
              <p className="mt-3 whitespace-pre-line text-center text-sm leading-relaxed">
                {bn ? won.prize.details_bn : won.prize.details_en || won.prize.details_bn}
              </p>
              <p className="mt-4 rounded-xl border border-dashed border-primary/30 p-3 text-center text-xs">
                {bn
                  ? "৭ দিনের মধ্যে ব্যবহার করুন। টাকা/ডেলিভারি ছাড় Checkout-এ প্রযোজ্য শর্ত পূরণ করলে যুক্ত হবে।"
                  : "Valid for 7 days. Cash/delivery discount applies at checkout when conditions are met."}
              </p>
            </div>
            <button onClick={close} className="ecory-spin-cta">
              {bn ? "অফারটি নিন" : "Claim your offer"} →
            </button>
            <p className="text-center text-xs">
              {bn
                ? "বন্ধ করলেও আপনার জেতা অফারের পেজ খুলবে।"
                : "Closing also opens your winning offer."}
            </p>
          </>
        ) : (
          <>
            <span className="ecory-spin-kicker">ECORY · SPECIAL REWARDS</span>
            <Wheel config={c} angle={angle} bn={bn} />
            <DialogTitle className="text-center text-2xl font-semibold">
              {bn ? c.title_bn : c.title_en || c.title_bn}
            </DialogTitle>
            <p className="text-center text-sm">
              {bn ? c.subtitle_bn : c.subtitle_en || c.subtitle_bn}
            </p>
            <button onClick={() => void spin()} disabled={busy} className="ecory-spin-cta">
              {busy
                ? bn
                  ? "ভাগ্য ঘুরছে…"
                  : "Spinning…"
                : !user
                  ? bn
                    ? "লগইন করে স্পিন করুন"
                    : "Sign in to spin"
                  : bn
                    ? "স্পিন করুন"
                    : "Spin now"}
            </button>
            <p className="text-center text-xs">
              {bn
                ? "প্রতি অ্যাকাউন্টে একবার · পুরস্কার সার্ভারে সংরক্ষিত থাকে"
                : "One spin per account · Your reward is saved securely"}
            </p>
            <ul className="sr-only">
              {c.prizes.map((p) => (
                <li key={p.id}>{bn ? p.name_bn : p.name_en || p.name_bn}</li>
              ))}
            </ul>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
