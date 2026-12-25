// كل التعامل مع Firebase هنا. يُحمَّل ديناميكياً حتى لا يمنع ظهور البطاقة بلا إنترنت.
import config from "../config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getFirestore, doc, onSnapshot, runTransaction, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const app = initializeApp(config.firebaseConfig);
const db = getFirestore(app);
const ref = (id) => doc(db, "customers", id);   // معرف المستند = customerId فلا يتكرر السجل

export function ensureCustomer(id) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref(id));
    if (snap.exists()) return false;
    tx.set(ref(id), { stamps: 0, totalRedeemed: 0, lastVisit: null, createdAt: serverTimestamp() });
    return true;
  });
}

export function watchCustomer(id, onData, onError) {
  return onSnapshot(
    ref(id),
    { includeMetadataChanges: true },
    (snap) => onData(snap.exists() ? snap.data() : null, snap.metadata.fromCache),
    onError
  );
}

// المعاملة (transaction) تمنع ضياع ختم أو تكراره إذا اشتغل جهازان معاً
export function addStamp(id) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref(id));
    if (!snap.exists()) throw new Error("not-found");
    const stamps = snap.data().stamps;
    if (stamps >= config.stampsRequired) throw new Error("card-full");
    tx.update(ref(id), { stamps: stamps + 1, lastVisit: serverTimestamp() });
  });
}

export function redeem(id) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref(id));
    if (!snap.exists()) throw new Error("not-found");
    const { stamps, totalRedeemed } = snap.data();
    if (stamps < config.stampsRequired) throw new Error("not-enough");
    tx.update(ref(id), { stamps: 0, totalRedeemed: totalRedeemed + 1, lastVisit: serverTimestamp() });
  });
}

// تسجيل دخول الكاشير (وضع "firebase" فقط)
async function authApi() {
  const m = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js");
  return { m, auth: m.getAuth(app) };
}
export async function signInCashier(password) {
  const { m, auth } = await authApi();
  await m.signInWithEmailAndPassword(auth, config.cashierEmail, password);
}
export async function hasCashierSession() {
  const { auth } = await authApi();
  await auth.authStateReady();
  return auth.currentUser?.email === config.cashierEmail;
}
export async function signOutCashier() {
  const { m, auth } = await authApi();
  await m.signOut(auth);
}
