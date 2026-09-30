# Ecory storefront redesign

## What will change

- Rebuild the app header with a left hamburger menu, centered Ecory logo, and a top-right cart with item count.
- Add a reference-style bottom bar with Home, All Products, Certificates, Health Tips, and Profile. The selected item expands; others stay compact.
- Put every destination inside the hamburger menu, including the five bottom-bar destinations, order tracking, doctor, reviews, articles, outlets, support, WhatsApp, and admin access.
- Replace the category grid with a horizontal swipeable row of equal-size boxes using the supplied icons. Each category opens its matching product list.
- Show only three compact shortcuts above the products: Doctor Advice, Reviews, and Certificates. Health Tips moves to the bottom bar.
- Turn the banner into an animated image carousel with multiple website images, soft slide transitions, and centered pagination dots.

## Product catalogue and shopping

- Import all products and current prices that can be verified from ecorybd.com and assign them to the requested groups:
  - পেট ও হজম
  - ব্যথার যত্ন
  - হার্ট ও সুগার
  - শ্বাসযত্ন ও অ্যালার্জি
  - শক্তি ও ওয়েলনেস
  - দৈনন্দিন পুষ্টি
- Keep search and category filtering, and add a heart control on every product card.
- Restyle product cards and cart to match the supplied mobile reference more closely.
- Keep checkout, Bangladesh delivery charges, payments, and order tracking working as they do now.

## Product details

- Add selectable weight/bottle/package variants where the source provides them; changing a variant updates its displayed price and available image.
- Present details in this order: authenticity and verified certification claims, premium description, benefits, usage instructions, cautions, and related products.
- Add a persistent bottom “Order Now” action with the selected price.
- Avoid inventing medical guarantees, certificates, variant images, or cautions that are not supplied or verifiable.

## Profile and saved items

- Add a Profile page containing favourites, saved items, recent order lookup, and quick links.
- Store favourites and saved items on the user’s device for now, so this works without forcing customer login.

## Content pages

- Organize Health Tips into clear natural-wellness categories and add a larger useful collection in Bangla with English switching.
- Populate reviews, certificates, banners, and outlets from ecorybd.com first, then use the supplied demo page only for items missing from the main website.
- Clearly label any demo-only information and omit unverifiable certificate claims or media.

## Motion and polish

- Add subtle card entrance animations, smooth carousel motion, and a restrained pull/scroll depth effect.
- Respect reduced-motion settings and keep all text, controls, and fixed navigation clear on mobile and desktop.

## Technical details

- Add `/products` and `/profile` pages with unique sharing metadata; preserve existing public page addresses.
- Extend local store state for favourites/saved items and variant-aware cart lines without changing order pricing rules until variant prices are represented safely.
- Reuse the current content database and admin controls; only add fields or content records when verified source data requires them.
- Verify the home, category filtering, product variants, favourite flow, cart, hamburger menu, bottom navigation, and mobile layouts in the running app.
