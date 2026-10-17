import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useStore } from "@/lib/store";
import { uiClient } from "@/lib/presentation";
import {
  spinCampaign,
  spinTarget,
  readGuestClaim,
  saveGuestClaim,
  type SpinConfig,
  type SpinAward,
} from "@/lib/spin";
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
  const { lang } = useStore(),
    bn = lang === "bn",
    nav = useNavigate();
  const [c, setC] = useState<SpinConfig | null>(null),
    [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [angle, setAngle] = useState(0),
    [won, setWon] = useState<SpinAward | null>(null),
    [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [formError, setFormError] = useState("");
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
    void spinCampaign()
      .then((cfg) => {
        if (!active || !cfg.enabled || cfg.prizes.length !== 8) return;
        setC(cfg);
        const saved = readGuestClaim();
        if (saved?.campaign === cfg.campaign) {
          setName(saved.name);
          setPhone(saved.phone);
          if (
            saved.award &&
            !saved.award.order_code &&
            new Date(saved.award.expires_at) > new Date()
          )
            setWon(saved.award);
        }
        try {
          if (sessionStorage.getItem("ecory-guest-spin-seen:" + cfg.campaign)) return;
        } catch {}
        setOpen(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  function close() {
    if (lock.current) return;
    setOpen(false);
    try {
      sessionStorage.setItem("ecory-guest-spin-seen:" + c?.campaign, "1");
    } catch {}
    if (won) void nav({ href: spinTarget(won.prize.link) || "/products" });
  }
  async function spin() {
    if (lock.current) return;
    setFormError("");
    if (name.trim().length < 2) {
      setFormError(bn ? "আপনার নাম লিখুন" : "Enter your name");
      return;
    }
    const digits = phone
      .replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d).toString())
      .replace(/\D/g, "")
      .replace(/^880/, "0");
    if (!/^01[3-9][0-9]{8}$/.test(digits)) {
      setFormError(bn ? "সঠিক মোবাইল নম্বর দিন" : "Enter a valid Bangladesh mobile number");
      return;
    }
    const old = readGuestClaim(),
      claim =
        old?.campaign === c!.campaign && old.phone === digits
          ? { ...old, name: name.trim() }
          : {
              campaign: c!.campaign,
              name: name.trim(),
              phone: digits,
              token: crypto.randomUUID() + crypto.randomUUID(),
            };
    if (!saveGuestClaim(claim)) {
      setFormError(
        bn
          ? "পুরস্কার রাখতে browser storage চালু করুন।"
          : "Enable browser storage to keep your reward.",
      );
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const r = await uiClient.rpc("draw_guest_spin", {
        _name: claim.name,
        _phone: digits,
        _token: claim.token,
      });
      if (r.error) throw r.error;
      const a = r.data as SpinAward;
      saveGuestClaim({ ...claim, award: a });
      const index = c!.prizes.findIndex((p) => p.id === a.prize.id);
      if (index < 0) {
        setWon(a);
        setBusy(false);
        lock.current = false;
        return;
      }
      setAngle(1800 + 360 - (index + 0.5) * 45);
      timer.current = setTimeout(() => {
        if (mounted.current) {
          setWon(a);
          setBusy(false);
          lock.current = false;
        }
      }, 5300);
    } catch (e) {
      lock.current = false;
      setBusy(false);
      const m = (e as Error).message;
      setFormError(
        m.includes("PHONE_ALREADY_SPUN")
          ? bn
            ? "এই নম্বরে এই ক্যাম্পেইনে ইতিমধ্যে স্পিন হয়েছে।"
            : "This number has already spun in this campaign."
          : bn
            ? "স্পিন হয়নি। আবার চেষ্টা করুন।"
            : "Unable to spin. Please retry.",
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
                  }}
                />
              ))}
            </div>
            <span className="ecory-spin-kicker">ECORY · THANK YOU</span>
            <DialogTitle className="text-center text-3xl font-semibold">
              {bn ? "অভিনন্দন!" : "Congratulations!"}
            </DialogTitle>
            <p className="text-center">
              {won.customer_name}
              {bn ? ", আপনি জিতেছেন!" : ", you won!"}
            </p>
            <div className="ecory-spin-reward">
              {won.prize.image ? (
                <img src={won.prize.image} alt="" className="mx-auto h-36 w-full object-contain" />
              ) : (
                <span className="block text-center text-5xl">🎁</span>
              )}
              <h3 className="mt-4 text-center text-2xl font-semibold">
                {bn ? won.prize.name_bn : won.prize.name_en || won.prize.name_bn}
              </h3>
              <p className="mt-3 whitespace-pre-line text-center text-sm leading-relaxed">
                {bn ? won.prize.details_bn : won.prize.details_en || won.prize.details_bn}
              </p>
              <div className="ecory-spin-coupon">
                <span className="text-xs">{bn ? "আপনার কুপন কোড" : "Your coupon code"}</span>
                <strong className="mt-1 block break-all text-3xl font-semibold tracking-wider">
                  {won.prize.coupon}
                </strong>
                <button
                  onClick={() =>
                    void (navigator.clipboard
                      ? navigator.clipboard
                          .writeText(won.prize.coupon)
                          .then(() => toast.success(bn ? "কপি হয়েছে" : "Copied"))
                          .catch(() =>
                            toast.info(bn ? "কোডটি কপি করে নিন" : "Please copy the code"),
                          )
                      : toast.info(bn ? "কোডটি কপি করে নিন" : "Please copy the code"))
                  }
                  className="mt-2 text-xs underline"
                >
                  {bn ? "কোড কপি করুন" : "Copy code"}
                </button>
                <p className="mt-3 text-xs">
                  {bn ? "সর্বনিম্ন কেনাকাটা: ৳" : "Minimum purchase: BDT "}
                  {won.prize.minimum.toLocaleString(bn ? "bn-BD" : "en-US")} ·{" "}
                  {bn ? "৭ দিন বৈধ" : "Valid 7 days"}
                </p>
              </div>
              <div className="mt-3 rounded-xl bg-stone-50 p-3 text-center">
                <span className="text-xs">{bn ? "ফোন নম্বর" : "Phone number"}</span>
                <strong className="block">{won.phone}</strong>
              </div>
            </div>
            <button onClick={close} className="ecory-spin-cta">
              {bn ? "অফারটি নিন" : "Claim your offer"} →
            </button>
            <p className="text-center text-xs">
              {bn
                ? "অর্ডারে লগইন করে একই নম্বর ও কুপন ব্যবহার করুন।"
                : "Sign in at checkout and use this phone number and coupon."}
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
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void spin();
              }}
              className="space-y-3"
            >
              <label className="block text-sm">
                {bn ? "আপনার নাম" : "Your name"}
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  disabled={busy}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border bg-white px-4 py-3"
                />
              </label>
              <label className="block text-sm">
                {bn ? "ফোন নম্বর" : "Phone number"}
                <input
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  disabled={busy}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="mt-1 w-full rounded-xl border bg-white px-4 py-3"
                />
              </label>
              {formError && (
                <p role="alert" className="text-sm">
                  {formError}
                </p>
              )}
              <button disabled={busy} className="ecory-spin-cta">
                {busy ? (bn ? "স্পিন হচ্ছে…" : "Spinning…") : bn ? "স্পিন করুন" : "Spin now"}
              </button>
            </form>
            <p className="text-center text-xs">
              {bn
                ? "নম্বরপ্রতি একবার · লগইন লাগে না · সক্রিয় ৩টি পুরস্কারের মধ্য থেকে ফল নির্ধারিত হয়"
                : "Once per phone · No login required · Result drawn from 3 active promotional prizes"}
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
