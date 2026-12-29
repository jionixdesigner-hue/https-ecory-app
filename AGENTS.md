Ecory runs independently on Vercel and the Ecory-owned Supabase project. Preserve published Git history.

- Keep favourites in `StoreProvider`: guest saves use local storage, while signed-in saves merge into the user-owned `favourites` table so every product surface shares one state.
- Admin panel lives in `src/routes/admin.tsx`. Staff roles are `admin`, `order_manager`, `content_editor` and `viewer` in `user_roles`; RLS and admin RPCs check `staff_can(uid, area, write)` (areas: orders, content, report, settings; only admin writes settings). The first admin is granted only via SQL; after that only an admin can add, change or remove staff, through `admin_set_staff_role` / `admin_remove_staff` (the last admin cannot be removed) — no self-escalation. A new admin policy needs a matching `staff:` read/write mirror, or staff lose that table.
- Doctor booking fee receipts are admin-only for unpaid legacy rows with no checkout intent; the database guard protects gateway-linked payments and permits logistics edits without relabelling unpaid fees.
- Admin uploads go to the private `media` bucket and are stored as 10-year signed URLs, because public buckets are blocked on this project.
- Storefront reads categories, banners, outlets, contacts, delivery fees, payment switches and BSTI badges from the database; hard-coded values in `src/lib/contacts.ts`/`store.tsx` are fallbacks only.

- Every route declares `staticData.sitemap`; the router-derived sitemap enumerates only eligible public pages; dynamic content must use paginated published records through a session-free public client, so private content stays excluded.
