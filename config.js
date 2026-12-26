// ══════════════════════════════════════════════
//  إعدادات المحل — هذا هو الملف الذي تغيّره لكل زبون جديد
// ══════════════════════════════════════════════
export default {
  shopName: "مأكولات تفاحة",
  idPrefix: "TF",                 // حرفان إنكليزيان يبدأ بهما رقم البطاقة

  colors: {
    primary: "#7a0c14",           // أحمر داكن
    primaryDark: "#4a060b",
    gold: "#d4a93c",              // ذهبي
    cream: "#fdf7ea",
  },

  stampsRequired: 7,              // إذا غيّرته فغيّر الرقم في ملفي القواعد أيضاً
  stampIcon: "🍎",
  rewardText: "وجبة مجانية عند اكتمال 7 أختام",
  cooldownMinutes: 10,            // تحذير إذا أضيف ختمان لنفس الزبون خلال هذه المدة

  // "pin"      : للتجربة فقط. الرمز أدناه مكشوف لأي شخص يفتح هذا الملف.
  // "firebase" : للبيع والتشغيل الفعلي. الكاشير يكتب كلمة مرور حساب Firebase.
  cashierMode: "pin",
  cashierPin: "199315",             // يُستعمل في وضع "pin" فقط
  cashierEmail: "cashier@example.com", // يُستعمل في وضع "firebase" فقط

  firebaseConfig: {
    apiKey: "AIzaSyDxMDFXqeof6nnPCz2cyJW506QsJ-rp5O0",
    authDomain: "loyalty-cards-template.firebaseapp.com",
    projectId: "loyalty-cards-template",
    storageBucket: "loyalty-cards-template.firebasestorage.app",
    messagingSenderId: "865487956983",
    appId: "1:865487956983:web:3a42030d3b0ebb99d81cf2",
  },
};
