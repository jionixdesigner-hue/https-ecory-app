// Takes screenshots of the live Ecory app (customer screens on a phone, admin panel on a desktop)
// for the team presentation. Runs in GitHub Actions: node scripts/screenshots/capture.mjs
//
// The admin panel is opened with a stand-in session inside this headless browser only: data
// requests still go to Supabase as the public (anon) role, so RLS decides what is visible and
// nothing private is read. Customer screens show only public catalogue content.
import { chromium, devices } from "playwright";
import fs from "node:fs";

const BASE = process.env.APP_URL || "https://app.ecorybd.com";
const OUT = process.env.SHOTS_DIR || "screenshots";
const REF = "zscgpczuneuqltbrgnck";
fs.mkdirSync(OUT, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = [];

async function settle(page, extra = 2500) {
  try {
    await page.waitForLoadState("networkidle", { timeout: 20000 });
  } catch {}
  await wait(extra);
}

async function shot(page, name, opts = {}) {
  try {
    await page.screenshot({ path: `${OUT}/${name}.png`, ...opts });
    log.push(`ok ${name}`);
  } catch (e) {
    log.push(`fail ${name}: ${e.message}`);
  }
}

async function visit(page, path, name, { full = false, extra = 2500 } = {}) {
  try {
    await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 45000 });
    await settle(page, extra);
    await shot(page, name);
    if (full && TALL) {
      const vp = page.viewportSize();
      await page.setViewportSize({ width: vp.width, height: TALL });
      await settle(page, 1500);
      await shot(page, name + "-tall");
      await page.setViewportSize(vp);
    }
  } catch (e) {
    log.push(`fail ${name}: ${e.message}`);
  }
}

const browser = await chromium.launch();

/* ---------------- customer app (phone) ---------------- */
const ONLY_ADMIN = process.env.ONLY_ADMIN === "1";
const ONLY_DOCTOR = process.env.ONLY_DOCTOR === "1";
const phone = { ...devices["iPhone 14 Pro"], viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, locale: "bn-BD" };
const TALL = Number(process.env.TALL || 0);
const METHI = "f33eca21-6626-4a0f-9379-5a94ceb6df49";
const ASHWA = "323ce042-c23e-45a9-9482-7888ac506230";

const ONLY_ACCOUNT = process.env.ONLY_ACCOUNT === "1";
if (!ONLY_ADMIN && !ONLY_DOCTOR && !ONLY_ACCOUNT) {
  // first visit: spin wheel popup
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage();
  await visit(page, "/", "01-spin", { extra: 6000 });
  await ctx.close();
}
if (!ONLY_ADMIN && !ONLY_ACCOUNT) {
  const ctx = await browser.newContext(phone);
  await ctx.addInitScript(({ methi, ashwa }) => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) {
      if (String(k).startsWith("ecory-guest-spin-seen")) return "1";
      return get.call(this, k);
    };
    try {
      if (!localStorage.getItem("ecory-cart"))
        localStorage.setItem("ecory-cart", JSON.stringify([{ id: methi, qty: 1 }, { id: ashwa, qty: 1 }]));
      if (!localStorage.getItem("ecory-favourites")) localStorage.setItem("ecory-favourites", JSON.stringify([methi]));
    } catch {}
  }, { methi: METHI, ashwa: ASHWA });
  const page = await ctx.newPage();
  if (ONLY_DOCTOR) {
    await visit(page, "/doctor?doctor=f3bd8adb-3bd0-444b-90ac-3120b3b22e67", "08b-doctor-profile", { full: true });
    await visit(page, "/doctor?doctor=f3bd8adb-3bd0-444b-90ac-3120b3b22e67&book=phone", "08c-doctor-book", { full: true });
    await ctx.close();
  } else {
  await visit(page, "/", "02-home", { full: true });
  await visit(page, "/products", "03-products", { full: true });
  await visit(page, `/product/${METHI}`, "04-product", { full: true });
  await visit(page, "/cart", "05-cart", { full: true });
  await visit(page, "/checkout", "06-checkout", { full: true });
  await visit(page, "/track", "07-track", { full: true });
  await visit(page, "/doctor", "08-doctor", { full: true });
  await visit(page, "/doctor?doctor=f3bd8adb-3bd0-444b-90ac-3120b3b22e67", "08b-doctor-profile", { full: true });
  await visit(page, "/doctor?doctor=f3bd8adb-3bd0-444b-90ac-3120b3b22e67&book=phone", "08c-doctor-book", { full: true });
  try {
    // pick the first available date and time so the form shows a filled schedule
    await page.locator(".doctor-checkout-form button", { hasText: /\d|[০-৯]/ }).first().click({ timeout: 4000 });
    await settle(page, 1200);
    await shot(page, "08d-doctor-book-date");
  } catch (e) { log.push(`skip 08d: ${e.message}`); }
  await visit(page, "/tips", "09-tips", { full: true });
  try {
    const href = await page.locator('a[href*="/article/"]').first().getAttribute("href", { timeout: 5000 });
    if (href) await visit(page, href, "10-article", { full: true });
  } catch {}
  await visit(page, "/certifications", "11-certificates", { full: true });
  await visit(page, "/reviews", "12-reviews", { full: true });
  await visit(page, "/offers", "13-offers", { full: true });
  await visit(page, "/favourites", "14-favourites");
  await visit(page, "/profile", "15-profile", { full: true });
  await visit(page, "/outlets", "16-outlets");
  await visit(page, "/about", "17-about", { full: true });
  await ctx.close();
  }
}


/* ---------------- account: sign up, OTP login, logged-in profile and doctor booking ---------------- */
// Everything runs inside this headless browser with a stand-in customer: the OTP request and its
// check are answered here (no SMS is sent), the stand-in's own rows (profile, orders, address) are
// sample data served here, and every other data call goes to Supabase as the public (anon) role.
if (process.env.ONLY_ACCOUNT === "1") {
  const UID = "00000000-0000-4000-8000-000000000777";
  const user = { id: UID, aud: "authenticated", role: "authenticated", phone: "0160400****", email: "", app_metadata: { provider: "phone", providers: ["phone"] }, user_metadata: { full_name: "মাহদি হাসান রিয়াদ" }, created_at: "2026-12-01T00:00:00Z", phone_confirmed_at: "2026-12-01T00:00:00Z" };
  const session = { access_token: "presentation", token_type: "bearer", expires_in: 3600 * 24 * 365, expires_at: Math.floor(Date.now() / 1000) + 3600 * 24 * 365, refresh_token: "presentation", user };
  const now = Date.now();
  const iso = (d) => new Date(now - d * 86400000).toISOString();
  const fake = {
    profiles: { id: UID, full_name: "মাহদি হাসান রিয়াদ", phone: "0160400****", email: "", avatar: "", updated_at: iso(1) },
    orders: [
      { id: "o1", code: "ECR-1048", status: "confirmed", total: 1180, subtotal: 1120, delivery_fee: 60, payment_method: "bkash", items: [{ id: METHI, name: "মেথিমিক্স", qty: 1, price: 590 }, { id: ASHWA, name: "থানকুয়ান", qty: 1, price: 530 }], address: "চাঁচড়া, সদর, যশোর", created_at: iso(0) },
      { id: "o2", code: "ECR-0991", status: "delivered", total: 650, subtotal: 590, delivery_fee: 60, payment_method: "cod", items: [{ id: METHI, name: "মেথিমিক্স", qty: 1, price: 590 }], address: "চাঁচড়া, সদর, যশোর", created_at: iso(12) },
    ],
    addresses: [{ id: "a1", user_id: UID, name: "মাহদি হাসান রিয়াদ", phone: "0160400****", address: "চাঁচড়া, সদর, যশোর", area: "যশোর", label: "বাসা", is_default: true, district_id: "", upazila_id: "", local_area: "চাঁচড়া", street_address: "", created_at: iso(5) }],
    doctor_bookings: [],
  };
  const ctx = await browser.newContext(phone);
  await ctx.addInitScript(() => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) {
      if (String(k).startsWith("ecory-guest-spin-seen")) return "1";
      return get.call(this, k);
    };
  });
  const routes = [];
  const addRoute = async (re, fn) => { routes.push([re, fn]); await ctx.route(re, fn); };
  await addRoute(/\/auth\/v1\//, (route) => {
    const url = route.request().url();
    if (url.includes("/otp")) return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    if (url.includes("/logout")) return route.fulfill({ status: 204, body: "" });
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(url.includes("/user") ? user : session) });
  });
  await addRoute(/\/(rest|functions|storage)\/v1\//, (route) => {
    const req = route.request();
    const url = req.url();
    const m = url.match(/\/rest\/v1\/([a-z_]+)/);
    if (m && fake[m[1]] !== undefined && (url.includes(UID) || m[1] === "profiles")) {
      if (req.method() !== "GET") return route.fulfill({ status: 201, contentType: "application/json", body: "[]" });
      const one = (req.headers()["accept"] || "").includes("vnd.pgrst.object");
      const v = fake[m[1]];
      const body = one ? (Array.isArray(v) ? (v[0] ?? null) : v) : Array.isArray(v) ? v : [v];
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    }
    const headers = { ...req.headers() };
    delete headers.authorization;
    return route.continue({ headers });
  });
  const page = await ctx.newPage();
  const type = async (sel, text) => { const el = page.locator(sel).first(); await el.click({ timeout: 6000 }); await el.fill(""); await el.type(text, { delay: 30 }); };
  try {
    await page.goto(BASE + "/profile", { waitUntil: "domcontentloaded", timeout: 45000 });
    await settle(page, 3000);
    await shot(page, "40-profile-out");
    await page.locator("a,button", { hasText: /লগইন \/ অ্যাকাউন্ট খুলুন/ }).first().click({ timeout: 6000 });
    await settle(page, 2000);
    await shot(page, "40-login");
    // sign up
    await page.locator("button", { hasText: /^\s*অ্যাকাউন্ট খুলুন\s*$/ }).last().click({ timeout: 6000 });
    await settle(page, 1200);
    await type('input[placeholder="আপনার নাম"]', "মাহদি হাসান রিয়াদ");
    await type('input[placeholder="ইমেইল অথবা ফোন"]', "0160400****");
    await type('textarea[placeholder="পূর্ণ ঠিকানা"], input[placeholder="পূর্ণ ঠিকানা"]', "চাঁচড়া, সদর, যশোর");
    { const el = page.locator('input[autocomplete="new-password"]').first(); await el.click({ timeout: 6000 }); await el.type("ecory2026", { delay: 30 }); }
    { const el = page.locator('input[autocomplete="new-password"]').nth(1); await el.click({ timeout: 6000 }); await el.type("ecory2026", { delay: 30 }); }
    try { await page.locator('input[type="checkbox"]').first().check({ timeout: 3000 }); } catch {}
    await settle(page, 600);
    await shot(page, "41-signup");
    await page.setViewportSize({ width: 393, height: TALL || 1400 }); await settle(page, 800); await shot(page, "41-signup-tall"); await page.setViewportSize({ width: 393, height: 852 });
    // back to login, OTP tab
    await page.locator("button", { hasText: /^\s*লগইন\s*$/ }).last().click({ timeout: 6000 });
    await settle(page, 1000);
    await page.locator('[role="tab"]', { hasText: "OTP" }).first().click({ timeout: 6000 });
    await type('input[placeholder="ইমেইল অথবা ফোন"]', "0160400****");
    await settle(page, 600);
    await shot(page, "42-login-otp");
    await page.locator('input[placeholder="ইমেইল অথবা ফোন"]').first().fill("01604000000");
    await page.locator("button", { hasText: /OTP পাঠান/ }).first().click({ timeout: 6000 });
    await settle(page, 1800);
    await shot(page, "43-otp-sent");
    await type('input[placeholder="OTP লিখুন"]', "482913");
    await settle(page, 500);
    await shot(page, "44-otp-typed");
    await page.locator("button", { hasText: /OTP নিশ্চিত করুন/ }).first().click({ timeout: 6000 });
    await settle(page, 4000);
    await page.goto(BASE + "/profile", { waitUntil: "domcontentloaded", timeout: 45000 });
    await settle(page, 3500);
    await shot(page, "45-profile-in");
    await page.setViewportSize({ width: 393, height: TALL || 2200 }); await settle(page, 1500); await shot(page, "45-profile-in-tall"); await page.setViewportSize({ width: 393, height: 852 });
  } catch (e) { log.push(`fail account: ${e.message}`); await shot(page, "4x-error"); }
  await ctx.close();
  const ctx2 = await browser.newContext(phone);
  await ctx2.addInitScript(({ key, value }) => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) {
      if (String(k).startsWith("ecory-guest-spin-seen")) return "1";
      return get.call(this, k);
    };
    try { localStorage.setItem(key, value); } catch {}
  }, { key: `sb-${REF}-auth-token`, value: JSON.stringify(session) });
  for (const [re, fn] of routes) await ctx2.route(re, fn);
  const page2 = await ctx2.newPage();
  await visit(page2, "/profile", "45b-profile-in", { full: true, extra: 3500 });
  // logged-in doctor profile and booking form
  await visit(page2, "/doctor?doctor=f3bd8adb-3bd0-444b-90ac-3120b3b22e67", "46-doctor-profile-in", { full: true });
  await visit(page2, "/doctor?doctor=f3bd8adb-3bd0-444b-90ac-3120b3b22e67&book=phone", "47-doctor-book-in", { full: true, extra: 3500 });
  const type2 = async (sel, text) => { const el = page2.locator(sel).first(); await el.click({ timeout: 6000 }); await el.fill(""); await el.type(text, { delay: 30 }); };
  try {
    await type2('input[name="name"]', "মাহদি হাসান রিয়াদ");
    await page2.locator('input[name="phone"]').first().fill("0160400****");
    await type2('input[name="age"]', "38");
    try { await type2('textarea[name="address"]', "চাঁচড়া, সদর, যশোর"); } catch {}
    try { await type2('.doctor-checkout-form textarea:not([name="address"])', "গ্যাস্ট্রিক আর বুক জ্বালা, ৩ মাস ধরে"); } catch {}
    await page2.mouse.click(5, 5);
    await settle(page2, 1200);
    await shot(page2, "48-doctor-book-filled");
    await page2.setViewportSize({ width: 393, height: TALL || 2200 }); await settle(page2, 1500); await shot(page2, "48-doctor-book-filled-tall"); await page2.setViewportSize({ width: 393, height: 852 });
  } catch (e) { log.push(`fail doctor form: ${e.message}`); await shot(page2, "48-error"); }
  await ctx2.close();
}

/* ---------------- admin panel (desktop) ---------------- */
if (process.env.ONLY_PHONE !== "1") {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "bn-BD" });
  const user = { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "admin@ecorybd.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
  const session = { access_token: "presentation", token_type: "bearer", expires_in: 3600 * 24 * 365, expires_at: Math.floor(Date.now() / 1000) + 3600 * 24 * 365, refresh_token: "presentation", user };
  await ctx.addInitScript(({ key, value }) => {
    try { localStorage.setItem(key, value); } catch {}
  }, { key: `sb-${REF}-auth-token`, value: JSON.stringify(session) });
  // Auth calls get the stand-in user; database calls run as the public role (no Authorization).
  await ctx.route(/\/auth\/v1\//, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(route.request().url().includes("/user") ? user : session) }));
  await ctx.route(/\/(rest|functions|storage)\/v1\//, (route) => {
    if (route.request().url().includes("/rpc/has_role")) {
      return route.fulfill({ status: 200, contentType: "application/json", body: "true" });
    }
    const headers = { ...route.request().headers() };
    delete headers.authorization;
    return route.continue({ headers });
  });
  const page = await ctx.newPage();
  await visit(page, "/admin", "20-admin-dashboard", { full: true, extra: 4000 });
  const tabs = [
    ["অর্ডার সামারি", "21-admin-order-summary"],
    ["প্রোডাক্ট", "22-admin-products"],
    ["ক্যাটাগরি", "23-admin-categories"],
    ["অফার", "24-admin-offers"],
    ["স্পিন পোর্টাল", "25-admin-spin"],
    ["প্রোমো কোড", "26-admin-promo"],
    ["ব্যানার ও হোম", "27-admin-banners"],
    ["অর্ডার", "28-admin-orders"],
    ["গ্রাহক", "29-admin-customers"],
    ["নোটিফিকেশন", "30-admin-notifications"],
    ["হেলথ টিপস ও ব্লগ", "31-admin-blog"],
    ["রিভিউ", "32-admin-reviews"],
    ["সার্টিফিকেট", "33-admin-certificates"],
    ["ডাক্তার", "34-admin-doctors"],
    ["যোগাযোগ, ডেলিভারি, পেমেন্ট", "35-admin-settings"],
    ["লোগো ও ব্র্যান্ডিং", "36-admin-branding"],
  ];
  for (const [label, name] of tabs) {
    try {
      await page.locator("#admin-menu-list button", { hasText: new RegExp(`^\\s*${label}\\s*$`) }).first().click({ timeout: 8000 });
      await settle(page, 2500);
      await shot(page, name);
    } catch (e) {
      log.push(`fail ${name}: ${e.message}`);
    }
  }
  await ctx.close();
}

await browser.close();
fs.writeFileSync(`${OUT}/log.txt`, log.join("\n") + "\n");
console.log(log.join("\n"));
