# Ecory Admin Panel - Full Build

Replace the current single-page admin with a secure, multi-section admin at `/admin` that controls all customer-facing content.

## Access
- `/admin` checks sign-in + admin role on the backend (role table + `has_role`). Every write is protected by admin-only access rules.
- Remove the "first signup becomes admin" shortcut; instead, you grant the first admin by email (instructions in the handover).
- Dashboard: shortcuts to Products, Categories, Orders, Content, Settings.

## Sections (built in phases)
1. **Products**: Bangla/English names, short/full description, benefits, ingredients, usage, precautions, category, related products, regular/sale price, offer text, stock, SKU, featured, order, images + gallery, certificate links. Status: draft / published / hidden / archived (archive instead of delete when orders exist).
2. **Variants**: pack/gram/ml options with label, SKU, price, sale price, stock, image, order, enabled. Savings calculated automatically; prices validated in ৳. Order prices stay as recorded.
3. **Images**: JPG/PNG upload to backend storage with preview, low-resolution warning, choose primary, reorder, link to variant. Background removal is not claimed; a processed transparent PNG is requested instead.
4. **Categories and order**: names, icon, visibility, order; drag-and-drop plus up/down buttons for product order.
5. **Home content**: banners (upload, link, description, order, hide), Home section visibility/order, featured products, mobile preview.
6. **Certificates**: documents/images/PDFs with title, issuer, scope, validity; badge mapping per product. BSTI starts on Methimix, Beetroot, Chia Seed, Honey only.
7. **Reviews, articles, tips**: reviews with optional name/rating (no auto ratings); articles/tips with draft/publish/archive, category, sources, review date.
8. **Contacts and outlets**: call, WhatsApp, imo, email, social links, outlets, doctors. Starts with the numbers and links you gave; Facebook/imo stay hidden until filled.
9. **Delivery and orders**: area charges, free-delivery threshold, payment method on/off (unconnected gateways can't be enabled), order list with status and tracking updates.
10. **History**: log of who changed prices/content and when; unsaved-change warning; Save/Cancel/Preview everywhere.

## Technical details
- Migrations: extend `products` (status, sku, stock, sale fields, gallery, ingredients, related, featured, badges), new `categories`, `banners`, `outlets`, `documents`, `product_documents`, `audit_log`, extend `posts`/`reviews`/`site_settings`; storage bucket `media` (public read, admin write). All with grants + RLS.
- `place_order` reads prices from the database (already does) and uses configured delivery fees.
- Storefront reads categories, banners, contacts and delivery fees from the database instead of hard-coded copies.
- Admin UI split into `src/routes/admin.*.tsx` route files with shared admin components.
- Verification: Playwright on mobile and desktop, a check that customers can't write, and a check that a price change shows up in cart but not in old orders.

## Handover
Admin URL, how to grant the first admin, and short steps for changing price, description, image and variants, plus a section-by-section report with any blockers.
