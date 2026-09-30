# পছন্দের পণ্য ও নেভিগেশন আপডেট

## কী তৈরি হবে

- Home, All Products এবং category-filtered product view-এর উপরের cart-এর পাশে outline heart button থাকবে। সেভ করা পণ্য থাকলে ছোট count badge দেখাবে।
- নতুন `/favourites` পেজে “পছন্দের পণ্য” শিরোনামে বর্তমান shared product-card design ও নির্ধারিত product order বজায় রেখে সব saved product দেখাবে।
- Saved page থেকে product খোলা, unsave করা, cart-এ যোগ করা এবং checkout-এ যাওয়া যাবে। কিছু সেভ না থাকলে পরিষ্কার empty state ও “প্রোডাক্ট দেখুন” button থাকবে।
- Product cards এবং Product Details-এর heart একই shared saved state ব্যবহার করবে; saved হলে filled heart দেখাবে এবং সব page সঙ্গে সঙ্গে update হবে।
- Guest favourites browser-এ থাকবে। গ্রাহক login করলে guest এবং account favourites duplicate ছাড়া merge হয়ে account-এ সংরক্ষিত হবে। Logout-এর পরে account-only favourites guest হিসেবে ফাঁস হবে না।
- Bottom navigation থেকে Certificate বাদ যাবে। Inactive item icon-এর নিচে label দেখাবে; active item fixed-height filled lime capsule হয়ে icon ও label পাশাপাশি দেখাবে। Width transition হবে মসৃণ, এবং narrow phone-এ clipping/overlap হবে না।
- Certificate Profile, hamburger menu এবং product trust links দিয়ে accessible থাকবে।

## ডেটা ও নিরাপত্তা

- Logged-in favourites-এর জন্য customer-owned backend table যোগ হবে। প্রতিটি account শুধু নিজের saved rows পড়তে, যোগ করতে ও সরাতে পারবে।
- Table access grants এবং row-level rules একই migration-এ থাকবে; product relation বিদ্যমান catalogue-কে ব্যবহার করবে।
- Guest-to-account merge login/session change-এর সময় idempotent upsert দিয়ে হবে, তাই duplicate তৈরি হবে না।

## যাচাই ও বাধ্যতামূলক চেকলিস্ট

- Guest save/unsave, top badge count, reload persistence এবং favourites page পরীক্ষা।
- Login-এর পর local favourites merge, duplicate prevention এবং backend persistence পরীক্ষা।
- Home, All Products, category view ও Product Details-এর heart state synchronisation পরীক্ষা।
- Favourites page থেকে product open, remove, cart add এবং checkout navigation পরীক্ষা।
- Empty state ও “প্রোডাক্ট দেখুন” action পরীক্ষা।
- Bottom navigation-এর inactive below-label, active side-label filled capsule, expand/collapse, removed Certificate, narrow-phone spacing এবং order-bar gap পরীক্ষা।
- Phone-width visual check, console/runtime errors এবং current build status পরীক্ষা।
- `roadmap.md`-এ দুই কাজের mandatory checklist ও completion state যোগ করা হবে; completion report-এ verified এবং blocked অংশ আলাদা দেখানো হবে।

## টেকনিক্যাল বিবরণ

- Existing StoreProvider-কে favourites-এর একমাত্র client state হিসেবে রেখে auth-aware sync যোগ করা হবে।
- Existing ProductCard, Shell, product query/order এবং checkout flow পুনঃব্যবহার করা হবে; অন্য page design পরিবর্তন হবে না।
- নতুন content route-এ স্বতন্ত্র title, description, Open Graph এবং Twitter metadata থাকবে।
