# রেফারেন্স ওয়েবসাইটের Button Update

Order Now: গাঢ় forest green gradient, সাদা লেখা।
Add to Cart: হালকা সবুজ, forest green লেখা ও পাতলা border।
File/gram/ml: সমান grid, অল্প rounded corner; selected option-এ হালকা সবুজ background, border ও tick।
Floating order bar পুরো rounded থাকবে। Shared সাধারণ buttons একই style পাবে।
পণ্যের variant, price, PNG ও cart animation-এর বর্তমান কাজ অক্ষত আছে।

## বসানোর নিয়ম
১. GitHub-এ একই path-এর এই ৫টি ফাইল Replace করুন:
src/styles.css
src/components/ProductCard.tsx
src/components/OrderBar.tsx
src/components/ui/button.tsx
src/routes/product.$id.tsx
২. Commit করুন, তারপর Lovable Publish/Update করুন।
৩. ফোনের APK bundled web assets ব্যবহার করলে নতুন APK build/install লাগবে। এই ZIP-এ নতুন APK নেই।
৪. এই appearance update-এর জন্য নতুন SQL চালাবেন না। আগের cumulative migrations ZIP-এ আছে।
