ECORY — SEPARATE SPIN PORTAL / PARTICIPANTS / PROFILE SPIN WIN

এই প্যাচ আগের Guest Spin Coupons + Order Summary আপডেটের ওপর বসাবেন। আগের আপডেট আবার দেওয়া লাগবে না। Source GitHub matching-files patch, APK নয়।

ধাপ
১. ZIP Extract করুন। src ও supabase-এর matching files GitHub-এ Replace/Add → Commit করুন। ফোল্ডার মুছবেন না।
২. setup/oct17-spin-profile-portals.sql পুরোটা Lovable Cloud SQL Editor-এ Run করুন। আগের Guest Spin SQL থাকা প্রয়োজন। এটি আগে Save করা পুরস্কার বা অংশগ্রহণকারীর তথ্য মুছবে না, Spin OFF-ও করবে না। Migration কপি একই SQL; এক কপিই Run করুন।
৩. Lovable Publish/Update করুন। Admin মেনুতে ‘স্পিন পোর্টাল’ ও ‘স্পিন অংশগ্রহণকারী’ পাবেন। Offers-এর ভিতরে Spin আর থাকবে না। Dashboard-এ দুইটির শর্টকাট থাকবে।
৪. Profile-এ ‘স্পিন উইন’ পাবেন। আগের Profile Menu কাস্টমাইজ করা থাকলেও SQL একটি নতুন item যোগ করবে; অন্য item মুছবে না। Profile Menu Editor থেকে নতুন option-এর নাম/icon/ক্রম/visibility বদলাতে পারবেন; target action:spin।
৫. ফোনে ইনস্টল করা bundled APK-তে নতুন UI পেতে নতুন APK build লাগবে। এই ZIP শুধু web/source update।

SPIN-এর চূড়ান্ত নিয়ম
Admin-এ ‘চাকায় মোট ঘর’ থেকে ৩–১২টি ঘর বেছে নিন। নাম ও ছবি দিয়ে সাজান। জিতবে tick থাকবে ঠিক ৩টি পুরস্কারে। গ্রাহক একটি পুরস্কার জিতবেন—টিক দেওয়া ঐ ৩টির যেকোনো একটি। ঘর কমানোর সময় বাদ পড়া শেষের ঘরগুলোতে winning tick থাকলে আগে tick সরাতে হবে। ৩টি tick না হলে Save বন্ধ।
বন্ধ Slot-এর Gift/Offer link বাস্তব offer না হলেও Save আটকাবে না; winning Gift/Offer-এ অবশ্যই আগে তৈরি করা প্রকাশিত /offers?offer=ID link লাগবে। টাকা/শতাংশ/ফ্রি ডেলিভারি winning slot-এর আগের minimum/coupon নিয়ম বজায় আছে।
গ্রাহকের spin footer থেকে active winners/ভেতরের নির্বাচন পদ্ধতি বোঝানো লেখা সরানো হয়েছে। public response-এ coupon ও admin-only eligibility/weight flags নেই; জেতার পর নিজের coupon পাওয়া যায়। মূল্য, কেনাকাটার শর্ত, expiry ও ব্যবহার নির্দেশনা রাখা হয়েছে। Payment/Notifications-এর কয়েকটি technical setup বাক্য customer-friendly করা হয়েছে। Admin-এ operational details ও validation errors থাকবে।

SPIN PARTICIPANTS
শুধু Admin নাম, নম্বর, campaign, পুরস্কার, coupon, ব্যবহৃত/অব্যবহৃত/মেয়াদ শেষ, account-এ save হয়েছে কি না, order code ও তারিখ দেখবেন। নাম/নম্বর/campaign search ও status filter আছে। প্রতি পৃষ্ঠায় ২৫টি row; pagination। Customer-এর private claim token দেখানো হয় না।

PROFILE — SPIN WIN
অতিথি হিসেবে আগের নিয়মেই নাম/নম্বর দিয়ে Spin। এরপর প্রথমবার সেই একই browser/app-এ লগইন করলে browser-এর private claim server-এ account-এর সঙ্গে bind হয়। অন্যের account-এ একই claim পরে নেওয়া যাবে না।
একবার account-এ যুক্ত হলে অন্য device-এ একই account দিয়ে Profile → Spin Win খুললেও পুরস্কার দেখা ও redeem করা যাবে। Account-এ যুক্ত করার আগে browser storage মুছে গেলে শুধু ফোন নম্বর লিখে উদ্ধার করার ব্যবস্থা নেই; নম্বরকে OTP-verified ধরে নেওয়া হয়নি।
Profile-এ reward image/name/details, coupon copy, minimum purchase, phone, expiry, used/available state ও offer নেওয়ার button থাকবে। Used/Expired পুরস্কারে নেওয়ার button থাকবে না।
Offer button-এর পর product/offer পেজ খুলবে; Checkout-এর promo field-এ coupon prefill হবে, Apply করতে হবে। Spin-এর একই phone, minimum purchase ও নির্দিষ্ট offer-এর শর্ত server-এ যাচাই হবে। সাধারণ promo-এর সঙ্গে stacking নয়। কুপন single-use; মেয়াদ আগের মতো ৭ দিন।
একটি অর্ডার তৈরি হলে coupon used হয়; failed/cancelled payment-এ automatic restoration নেই। Existing same-order retry বজায় আছে।
এই patch account-এ bind করা exact award ID দিয়ে order তৈরি করে, ফলে আলাদা campaign-এ একই code থাকলেও একই award replay-এ দ্বিতীয় order তৈরি হয় না।

পরীক্ষা
TypeScript noEmit ও Android web production build পাস। PostgreSQL-compatible local test-এ migration rerun, custom Profile menu preservation, guest draw, account binding, অন্য account-এর token দিয়ে দখল block, account থেকে অন্য browser-এ own award read/redeem, exact-award order replay, discount mismatch rollback, admin-only participants search/filter/pagination, private token exclusion, ৩/৮/১২ wheel slots ও exactly-3 eligible winner পরীক্ষা পাস। Test-এ existing catalogue/order functions stub করা হয়েছে; live payment ও physical phone visual test এখনও বাকি।
Assistant live GitHub/Cloud-এ deploy করেনি। SQL Run, Publish ও live পরীক্ষা আপনার deployment-এর পর হবে।
