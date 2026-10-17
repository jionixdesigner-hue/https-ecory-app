ECORY — OCT17 SPIN & WIN + BRAND OFFER BAR

আগের Oct15 আপডেটের ওপর এটি বসাবেন। এটি APK নয়, GitHub matching-files update ZIP।

ধাপ ১: ZIP Extract করুন। src ও supabase-এর ফাইলগুলো GitHub-এর একই পথে Replace/Add করে Commit করুন। ফোল্ডার মুছবেন না।
ধাপ ২: setup/oct17-spin.sql পুরোটা Lovable Cloud SQL Editor-এ Run করুন। এটি নতুন টেবিল ও RPC তৈরি করে। setup কপি ও migration একই; দুটো আলাদাভাবে Run করার দরকার নেই। আগের order/offer checkout এবং Oct15 আপডেট থাকা প্রয়োজন।
ধাপ ৩: Lovable Publish/Update করুন। এই Spin-এর জন্য নতুন Edge Function বা Secret লাগে না।
ধাপ ৪: Admin → Offers-এর শুরুতে Spin & Win পাবেন। চালু করুন, শিরোনাম/বিস্তারিত দিন, ২–৮টি আসল পুরস্কার যোগ করুন। ছবি Upload করুন। সব তথ্য সেভ করুন।
ধাপ ৫: লগইন করা customer দিয়ে নতুন browser session-এ পরীক্ষা করুন। ইনস্টল করা bundled APK-তে দেখতে নতুন APK build করতে হবে; এই ZIP আপলোড করলে পুরোনো APK-এর UI নিজে বদলাবে না।

ADMIN CONFIGURATION
- Campaign ID: একই ID-তে প্রতি অ্যাকাউন্টে একবার। নতুন Campaign ID দিলে সবাই নতুন সুযোগ পায়। শুধু লেখার ভুল ঠিক করার জন্য ID বদলাবেন না।
- বাংলা/ইংরেজি শিরোনাম ও সাবটাইটেল; চাকার মাঝের Logo; প্রতিটি পুরস্কারের নাম, বিস্তারিত, ছবি, Link, ধরন, টাকা/শতাংশ, minimum purchase এবং Weight বদলানো যায়।
- Logo 512×512 PNG; পুরস্কারের ছবি 800×800, 1:1 transparent PNG ভালো। ছবি বিকৃত বা crop করা হয় না। পুরস্কারের বড় নাম winner card-এ সম্পূর্ণ দেখায়; wheel-এর ছোট label সংক্ষিপ্ত।
- সমান Weight দিলে সমান সম্ভাবনা। Weight 2 বনাম 1 মানে দ্বিগুণ সম্ভাবনা। কাস্টমার নিজে ফল ঠিক করতে পারে না।
- Link হবে অ্যাপের /offers?offer=ACTUAL_ID, /product/ACTUAL_ID, /products অথবা /checkout?... । প্রকৃত ecory.app / www.ecory.app / Ecory Lovable URL-ও গ্রহণ করে অ্যাপের internal route-এ খোলে। বাইরের সাইট/ফোন/JavaScript URL নেয় না।
- প্রতিটি পুরস্কারে valid link দিন। টাকা/ডেলিভারি পুরস্কারে Product/All Products link দিন; checkout-এ server-verified award স্বয়ংক্রিয়ভাবে যোগ হয়।
- Gift/Combo-এর জন্য আগে আসল Combo/Offer তৈরি করুন যেখানে উপহারসহ পণ্য ও সঠিক দাম configure করা আছে। Spin সেটির page খোলে; নতুন উপহার, stock বা প্যাকেজিং নিজে বানায় না।

CUSTOMER FLOW
- পুরোনো entry offer-এর বদলে মাঝখানে বড় premium Spin popup। অতিথি দেখবে, স্পিন করতে লগইন করবে। লগইন করার পর Home-এ ফিরলে সুযোগ পাবে।
- Server একবার পুরস্কার বেছে সংরক্ষণ করে; refresh/retry-এ নতুন পুরস্কার হয় না। পুরস্কার ৭ দিন বৈধ।
- Wheel নির্ধারিত পুরস্কারে থামে; বড় congratulations card, পুরস্কারের ছবি/নাম/বিস্তারিত ও falling confetti। Reduced Motion-এ confetti বন্ধ।
- ফলাফলের × / বাইরের অংশ / Claim চাপলে সেই পুরস্কারের internal page-এ যায়। স্পিন চলার সময় বন্ধ/দ্বিতীয় স্পিন বন্ধ রাখা আছে। আগে বন্ধ করলে কোনো অজানা offer-এ নেয় না।
- Cash/%/Delivery award checkout-এ যাচাই হয়ে বিল থেকে বাদ যায়। Delivery discount বর্তমান অর্ডারের প্রকৃত delivery fee; নির্দিষ্ট ৮০/১২০ বানিয়ে বাদ নয়। Minimum purchase/মেয়াদ server-এ যাচাই হয়।
- সর্বশেষ অব্যবহৃত cash/%/delivery reward বেছে নেয়। অন্য Promo দিলে Spin ছাড় একসঙ্গে যোগ হয় না। Award একটি অর্ডার তৈরি হলেই ব্যবহৃত হয়; failed/cancelled payment-এ automatic reward restoration নয়। বিদ্যমান payment retry একই তৈরি হওয়া order-এর জন্য ব্যবহার করুন।
- জেতার আগে এক session-এ popup বন্ধ করলে একই session-এ বারবার আসে না। জেতা পুরস্কার browser storage-এর পরিবর্তে অ্যাকাউন্টের database-এ থাকে।

HOME OFFER BAR
চলমান অফার বার solid app brand color; icon/text সাদা। বিদ্যমান animation ও click link বজায়।

VALIDATION
TypeScript check এবং Android web build পাস। PostgreSQL-compatible local test-এ SQL rerun, login required, single campaign draw, owner RLS, অন্যের পুরস্কার block, fixed/%/actual delivery discount, minimum/expiry, tampered discount transaction rollback ও redemption replay পরীক্ষা পাস। Existing catalogue/order functions test-এ stub করা হয়েছে; live customer/payment/phone visual end-to-end পরীক্ষা এখনও হয়নি।
এই ZIP GitHub/Cloud/ফোনে assistant deploy করেনি। Publish, SQL Run, নতুন APK এবং live test বাকি।
