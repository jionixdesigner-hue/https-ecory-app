ECORY — GUEST SPIN / 8 SLOTS / 3 WINNERS / COUPONS / ORDER SUMMARY

এই প্যাচ আগের Oct17 Spin update-এর ওপর বসাবেন। নতুন request-এর ফাইলগুলোই আছে; আগের offer ticker logic বদলানো হয়নি। admin.tsx-এ Dashboard থেকে রিপোর্ট সরিয়ে আলাদা ‘অর্ডার সামারি’ menu ও Dashboard shortcut যুক্ত।

বসানোর ধাপ
১. Extract করে src ও supabase-এর matching files GitHub-এ Replace/Add → Commit করুন। ফোল্ডার মুছবেন না।
২. setup/oct17-guest-spin-coupons.sql পুরোটা Cloud SQL Editor-এ Run করুন। আগের Spin SQL দিয়ে spin_campaigns/spin_awards তৈরি থাকা প্রয়োজন। নতুন SQL পুরোনো draw বন্ধ করে দেয় এবং Spin প্রথমে OFF করে, যাতে ঠিক ৮ slot ও ৩ winner দিয়ে নতুন করে configure করতে পারেন।
৩. Dashboard-এর SQL আগে Run করা থাকলে আবার লাগে না। না করে থাকলে setup/oct17-business-dashboard.sql Run করুন। setup ও migration একই কপি; একটি কপিই চালাবেন।
৪. Lovable Publish/Update করুন। নতুন Edge Function/Secret লাগে না।
৫. Admin → Offers → Spin Portal-এ ৮ slot পূরণ করুন; ঠিক ৩টিতে ‘জিতবে’ tick দিন। প্রত্যেক winning slot-এর আলাদা coupon দিন। চালু করে Save করুন।
৬. নতুন browser session-এ Home খুলে নাম/ফোন দিয়ে পরীক্ষা করুন। ইনস্টল করা bundled APK-তে নতুন UI পেতে নতুন APK build লাগে; এটি APK নয়।

৮ SLOT ADMIN
সবসময় ৮টি compact box। প্রতিটিতে checkbox, ছোট image/নাম এবং details expand করার ব্যবস্থা। নাম বাংলা/English, শর্ত/বিস্তারিত, image upload, offer/product link, coupon, discount type, amount/percent, minimum order amount বদলানো যায়।
ঠিক ৩টি tick না হলে Save হয় না। ফল কেবল ঐ ৩টির মধ্যে সমান সম্ভাবনায় আসে। ৩টি winning slot-এ আলাদা coupon বাধ্যতামূলক; অন্য ৫টিতে coupon optional।
Fixed / Percent / Delivery Free-এর জন্য আপনার product page বা /products link দিন। Fixed/Percent winning reward-এ ছাড় >0 রাখুন। কোনো minimum না হলে 0।
Gift/Offer-এর জন্য আগে আসল উপহারসহ offer/কম্বো তৈরি করুন। প্রকাশিত /offers?offer=ID link দিন। Coupon কেবল সেই offer checkout-এ প্রযোজ্য; প্যাকেজে gift নিজে তৈরি বা নতুন stock invent করে না। তার বর্তমান offer price-ই bill-এ থাকে; gift coupon ওই প্যাকেজ claim করে, আলাদা নগদ discount যোগ করে না।
Spin coupon সাধারণ Promo Codes-এর কোডের সঙ্গে মেলাবেন না; server Save-এর সময় conflict আটকায়। একই generic promo পরে নতুন করে ঐ spin code দিয়ে তৈরি করবেন না।
ছবি 800×800 1:1 PNG; মাঝের logo 512×512। ছবি crop/stretch হয় না।

CUSTOMER FLOW
নাম ও বাংলাদেশি mobile number দিয়ে Spin; login/OTP লাগে না। বাংলা digits / +880 / 01 format normalize হয়। প্রতি phone/campaign একবার; একই browser retry নতুন ফল দেয় না। Server ফল ঠিক করে।
জেতার screen-এ customer name, বড় reward image/name/details, dashed coupon box, Copy button, minimum purchase, phone এবং falling confetti। Close/Claim চাপলে configured internal offer/product page খুলবে।
একটি customer-কে একটিই পুরস্কার দেওয়া হয়; ‘৩ winner’ মানে যে ৩টি slot tick আছে, ফল সেগুলোর একটি। ৩টি পুরস্কার একসঙ্গে নয়।
Phone ownership OTP দিয়ে যাচাই করা হচ্ছে না; এটি আপনার চাওয়া name+phone entry। এক নম্বরে সীমা আছে, কিন্তু একই ব্যক্তি ভিন্ন নম্বর দিলে শনাক্ত করার নিশ্চয়তা নয়।
Winning claim একটি random private token দিয়ে browser-এ থাকে; শুধু coupon string জানলেই অন্যের reward নেওয়া যায় না। ফোন নম্বর/কুপন public campaign data-তে ফেরত আসে না।
অর্ডার করতে app UI login চায়। Winning coupon redeem করার server RPC-ও login বাধ্যতামূলক। Profile-এ login করে checkout-এ ফিরুন; Spin করা একই browser/app, একই phone এবং coupon ব্যবহার করুন। Browser storage মুছে গেলে বা অন্য browser/device-এ শুধু code লিখলে token পাওয়া যাবে না; তা দিয়ে reward claim হবে না।
Checkout → Promo code section-এ winning coupon লিখে Apply করুন। আর auto discount নয়। Minimum/phone/offer/expiry server-এ যাচাই হয়। অন্য promo একসঙ্গে নয়।
কুপন ৭ দিন বৈধ এবং এক order-এ ব্যবহার হয়। Free delivery বর্তমান অর্ডারের প্রকৃত delivery fee বাদ দেয়। Paid order তৈরি হলে কুপন ব্যবহৃত হয়; failed/cancelled payment-এ automatic restoration নেই। বিদ্যমান same-order payment retry ব্যবহার করুন।
পুরোনো account-based spin_awards মুছে ফেলা হয়নি; নতুন guest coupon flow নতুন guest spins-এর জন্য।

ORDER SUMMARY
Admin menu-তে ‘অর্ডার সামারি’ আলাদা option; Dashboard-এ shortcut। ভিতরে মোট/Delivered/Cancelled/Pending মূল্য, date filter ও CSV থাকে। এটি saved orders-এর report, profit বা bank settlement নয়। Doctor booking এতে ধরা হয় না।

যাচাই
TypeScript এবং Android web build পাস। PostgreSQL-compatible local tests: migration rerun, ৮ slot/৩ tick validation, anonymous spin, eligible-only ফল, retry no reroll, hidden coupon/private customer rows, phone normalization, login-required redemption, token/phone/minimum/gift-target/expiry checks, tampered discount rollback ও single-use order পরীক্ষা পাস। Order Summary-এর date/admin/totals পরীক্ষাও পাস। Existing real catalogue/payment functions tests-এ stub করা হয়েছে; live payment/customer-phone visual test এখনও বাকি।
এই ZIP assistant লাইভ GitHub/Cloud-এ deploy করেনি।
