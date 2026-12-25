# قالب بطاقة الولاء الرقمية

## الرفع (يحتاج HTTPS)
1. Firebase Console ← Firestore Database ← Create database.
2. تبويب Rules: الصق محتوى `firestore.rules` (تجربة) أو `firestore.secure.rules` (تشغيل فعلي) ثم Publish.
3. ارفع كل الملفات مع المجلدات على GitHub Pages، أو نفّذ `firebase deploy --project <projectId>`.
4. الزبون يفتح `index.html` (اطبع رابطه QR وعلّقه في المحل)، والكاشير يفتح `cashier.html`.

## التشديد قبل 2027-01-24 (إلزامي قبل البيع)
وضع `pin` مكشوف: الرمز موجود داخل config.js، وأي شخص يستطيع الكتابة في قاعدة البيانات مباشرة.
1. Authentication ← Sign-in method ← فعّل Email/Password.
2. Authentication ← Users ← Add user: بريد الكاشير وكلمة مرور قوية (ليست 1234).
3. انسخ User UID، وفي Firestore أنشئ مجموعة `cashiers` ومستنداً معرّفه هذا الـ UID (أي حقل، مثل active: true).
4. في config.js: `cashierMode: "firebase"` و`cashierEmail: "البريد"`، واحذف قيمة `cashierPin`.
5. الصق `firestore.secure.rules` في Rules ثم Publish.
6. Authentication ← Settings ← Authorized domains: أضف نطاق الاستضافة.
7. مستحسن: فعّل App Check للحد من إنشاء سجلات وهمية (يحتاج إضافة كوده في js/db.js).

## نسخة لمحل جديد
- مشروع Firebase مستقل لكل محل.
- عدّل `config.js` و`manifest.json` (الاسم والألوان) واستبدل الأيقونتين في `icons/`.
- إذا تغيّر عدد الأختام: عدّل الرقم 7 في ملفي القواعد، والنص `rewardText`.
- إذا تغيّر idPrefix فاجعله حرفين A-Z.
- غيّر رابط المشروع في `firebase.json` عند الحاجة، وارفع `VERSION` في `sw.js` مع كل تحديث.

## حدود يجب أن يعرفها صاحب المحل
- البطاقة محفوظة في متصفح الزبون: مسح بيانات المتصفح أو تغيير الهاتف يعني بطاقة جديدة.
- في آيفون قد يكون لأيقونة الشاشة الرئيسية تخزين منفصل عن Safari: ليضف الزبون الأيقونة قبل أول ختم ويستعملها دائماً.
- الكاشير يحتاج إنترنت لإضافة الأختام.
- الخطة المجانية لـ Firestore لها حصة يومية للقراءة والكتابة.
