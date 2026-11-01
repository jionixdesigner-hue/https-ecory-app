# বাংলা ↔ English Translation — একবারের setup

১ নভেম্বরের পরীক্ষায় Ecory backend-এর admin-translate endpoint-এ 404 NOT_FOUND পাওয়া গেছে: function তখন deploy ছিল না। UI/SQL একা upload করলেই অনুবাদ চালু হয় না। নিচের ধাপে function deploy ও key configure করতে হবে।

Admin UI design API ছাড়াই কাজ করবে। অনুবাদ live করতে নিচের তিনটি কাজ দরকার। এই প্যাকেজ নিজে থেকে live SQL/secret/function deploy করে না।

## ১. SQL
আপনার Ecory project-এর SQL Editor-এ `setup/ADMIN-TRANSLATION.sql`-এর সব code Run করুন। এটি শুধু translation usage table ও quota function তৈরি করে। Product/order মুছে বা পরিবর্তন করে না; কাউকে Admin বানায় না।

## ২. Google Cloud Translation key
আপনার Google Cloud project-এ Cloud Translation API চালু করুন এবং প্রয়োজনীয় billing setup সম্পন্ন করুন। Cloud Translation-এর জন্য restricted API key তৈরি করুন। Project-এর server/Edge Function secrets-এ নাম দিন `GOOGLE_TRANSLATE_API_KEY` এবং value-তে key দিন। এটি `VITE_` variable নয়; GitHub, browser code বা chat-এ key দেবেন না। Google provider usage-এর আলাদা charge হতে পারে।

## ৩. Edge Function deploy
ফোল্ডার: `supabase/functions/admin-translate/index.ts`
Ecory-এর একই backend project-এ `admin-translate` নামে deploy করুন। এই function নিজেই Supabase auth server দিয়ে user token এবং `has_role(..., 'admin')` পরীক্ষা করে; anonymous/customer request অনুবাদ করতে পারে না।

Supabase CLI দিয়ে deploy করার project access থাকলে, project root-এ:

```sh
npx supabase login
npx supabase link --project-ref jlpdhyoxjuzxrhtkuwuu
npx supabase functions deploy admin-translate --no-verify-jwt
```

`--no-verify-jwt` এখানে শুধু gateway-এর legacy verification বন্ধ করে। Function-এর ভেতরের user validation ও Admin permission check চালু থাকে। পুরো project-এর auth settings বন্ধ করবেন না।

Lovable-managed backend-এ CLI access না থাকলে ওই project-এর Edge Function deployment সুবিধা দিয়ে এই function deploy করতে হবে। শুধু GitHub-এ upload করলে backend function বা API secret নিজে থেকে deploy হবে না।

Server runtime-এ standard `SUPABASE_URL` ও `SUPABASE_ANON_KEY` দরকার। এগুলো Supabase Edge runtime সাধারণত দেয়; আপনার runtime-এ না থাকলে সঠিক project-এর value configure করুন। অন্য website/custom domain ব্যবহার করলে `TRANSLATION_ALLOWED_ORIGINS` secret-এ পূর্ণ origin comma দিয়ে দিন।

## ব্যবহার
- Admin-এ আগে বাংলা বা English field-এ click করুন, তারপর “অনুবাদ করুন” চাপুন।
- “Auto বাংলা ↔ English” চালু রাখলে লেখা বন্ধ করার প্রায় ১.১ সেকেন্ড পর পাশের খালি field পূরণ হবে।
- আগের নিজের লেখা auto overwrite হয় না। Button দিয়ে বদলাতে চাইলে confirmation থাকবে।
- আগে auto-generated অনুবাদটুকু source edit করলে refresh হতে পারে। Target নিজে edit করলে সেটি আর auto বদলাবে না।
- অনুবাদ নিজে থেকে database-এ Save হয় না; দেখে প্রয়োজনে সংশোধন করে আগের Save button চাপুন।
- Number, URL, email, HTML tag ও hyphenated uppercase code সংরক্ষিত রাখা হয়। Product name-এর ভাষান্তর/বানান নিজে যাচাই করুন।
- শুধু বিদ্যমান বাংলা/English জোড়া field-এ কাজ করে। Price, SKU, mobile, link এবং এক ভাষার field নিজে থেকে অনুবাদ হয় না।
- প্রয়োজনীয় pair চেনা না গেলে অন্য কোনো box-এ আন্দাজে লেখা বসায় না।
- প্রতি Admin-এ দিনে ৩০০ request / সর্বোচ্চ ১ লাখ source character budget; সর্বোচ্চ ১২,০০০ character প্রতি request। Provider failure-এর attempt-ও budget-এ গণনা হয়। Budget বাংলাদেশ সময়ের দিন ধরে।
- API error/timeout বা এর মধ্যে নিজের লেখা বদলালে আগের লেখা অক্ষত থাকে।

## যাচাই
নতুন Product draft খুলে বাংলা name লিখে English name খালি রাখুন। Auto চালু করে দেখুন English বসে কি না। এরপর English নিজে edit করে বাংলা পাল্টান—নিজের English overwrite হবে না। দুই দিকেই test করুন। Existing live product-এ Save না করে test করা যায়।

Official documentation:
- https://docs.cloud.google.com/translate/docs/reference/rest/v2/translate
- https://supabase.com/docs/guides/functions/secrets
- https://supabase.com/docs/guides/functions/function-configuration
