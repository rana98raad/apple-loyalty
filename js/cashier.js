import config from "../config.js";
import { applyTheme, renderStamps, normalizeId } from "./common.js";

const $ = (id) => document.getElementById(id);
const secure = config.cashierMode === "firebase";
const SESSION = "loyalty:cashier";
let db, current = null, data = null, unsubscribe = null, scanner = null, busy = false, stale = true;

function say(text, type = "") {
  $("msg").hidden = !text;
  $("msg").textContent = text;
  $("msg").className = "banner " + type;
}

function explain(err) {
  console.error(err);
  const code = err.code || err.message;
  if (code === "permission-denied") return "رفضت قاعدة البيانات العملية. تأكد من قواعد الأمان وحساب الكاشير.";
  if (code === "resource-exhausted") return "انتهت حصة Firebase المجانية لهذا اليوم.";
  if (code === "card-full") return "البطاقة مكتملة، اصرف الهدية أولاً.";
  if (code === "not-enough") return "الأختام لم تكتمل (ربما صُرفت الهدية من جهاز آخر).";
  return "تعذر تنفيذ العملية. تحقق من الإنترنت ثم أعد المحاولة.";
}

async function loadDb() {
  return (db ??= await import("./db.js"));
}

// ───── الدخول ─────
function open() {
  $("login").hidden = true;
  $("app").hidden = false;
  say("");
}

$("login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const value = $("pin").value;
  $("pin").value = "";
  try {
    if (secure) await (await loadDb()).signInCashier(value);
    else {
      if (value !== config.cashierPin) return say("رمز الدخول غير صحيح", "err");
      sessionStorage.setItem(SESSION, "1");
    }
    open();
  } catch (err) {
    console.error(err);
    say(navigator.onLine ? "رمز الدخول غير صحيح أو الحساب غير مهيأ" : "تحتاج إلى إنترنت لتسجيل الدخول", "err");
  }
});

$("logout").addEventListener("click", async () => {
  sessionStorage.removeItem(SESSION);
  if (secure) await (await loadDb()).signOutCashier();
  location.reload();
});

// ───── بطاقة الزبون ─────
function render() {
  const need = config.stampsRequired;
  const stamps = data?.stamps ?? 0;
  renderStamps($("stamps"), stamps);
  $("count").textContent = data ? `${stamps}/${need}` : "…";
  $("total").textContent = data?.totalRedeemed ?? "…";
  $("last").textContent = data?.lastVisit
    ? data.lastVisit.toDate().toLocaleString("ar-IQ", { dateStyle: "short", timeStyle: "short" })
    : "—";
  const blocked = !data || busy || stale || !navigator.onLine;
  $("addBtn").disabled = blocked || stamps >= need;
  $("redeemBtn").disabled = blocked || stamps < need;
}

function close() {
  unsubscribe?.();
  unsubscribe = null;
  current = data = null;
  $("customer").hidden = true;
  $("scanner").hidden = false;
  $("manualId").value = "";
}

async function openCustomer(raw) {
  const id = normalizeId(raw);
  if (!id) return say("رقم البطاقة غير صحيح، تأكد من الأحرف", "err");
  if (!navigator.onLine) return say("لا يوجد إنترنت", "err");
  say("جارٍ تحميل البطاقة…");
  try {
    await loadDb();
    const isNew = await db.ensureCustomer(id);
    close();
    current = id;
    stale = true;
    $("custId").textContent = id;
    $("customer").hidden = false;
    $("scanner").hidden = true;
    render();
    unsubscribe = db.watchCustomer(id, (d, fromCache) => {
      data = d;
      stale = fromCache;
      render();
    }, (err) => say(explain(err), "err"));
    say(isNew ? "بطاقة جديدة، تم تسجيلها" : "");
  } catch (err) {
    say(explain(err), "err");
  }
}

async function act(fn, success) {
  if (busy || !current) return;
  busy = true;
  render();
  try {
    await fn(current);
    say(success, "ok");
  } catch (err) {
    say(explain(err), "err");
  } finally {
    busy = false;
    render();
  }
}

$("addBtn").addEventListener("click", () => {
  const last = data?.lastVisit?.toDate();
  const mins = last ? (Date.now() - last) / 60000 : Infinity;
  if (data.stamps > 0 && mins < config.cooldownMinutes &&
      !confirm("أضيف ختم لهذا الزبون قبل قليل. هل تريد إضافة ختم آخر؟")) return;
  act((id) => db.addStamp(id), "✅ أضيف الختم");
});

$("redeemBtn").addEventListener("click", () => {
  if (confirm("تأكيد صرف الهدية وتصفير العداد؟")) act((id) => db.redeem(id), "🎁 صُرفت الهدية وبدأت بطاقة جديدة");
});

$("nextBtn").addEventListener("click", () => { close(); say(""); });
$("manual").addEventListener("submit", (e) => { e.preventDefault(); openCustomer($("manualId").value); });

// ───── الكاميرا ─────
async function stopScan() {
  if (!scanner) return;
  const s = scanner;
  scanner = null;
  try { await s.stop(); s.clear(); } catch {}
  $("scanBtn").textContent = "📷 مسح رمز الزبون";
}

$("scanBtn").addEventListener("click", async () => {
  if (scanner) return stopScan();
  if (!window.Html5Qrcode) return say("لم تُحمّل مكتبة المسح. تحقق من الإنترنت أو استعمل البحث اليدوي.", "err");
  if (!navigator.mediaDevices?.getUserMedia) return say("الكاميرا تعمل فقط عبر HTTPS. استعمل البحث اليدوي.", "err");
  scanner = new Html5Qrcode("reader");
  $("scanBtn").textContent = "إيقاف الكاميرا";
  say("");
  try {
    await scanner.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 220, height: 220 } },
      async (text) => {
        if (!scanner) return;          // تجاهل القراءات المكررة
        await stopScan();
        openCustomer(text);
      });
  } catch (err) {
    console.error(err);
    scanner = null;
    $("scanBtn").textContent = "📷 مسح رمز الزبون";
    say(/NotAllowed|Permission/i.test(String(err))
      ? "رُفض إذن الكاميرا. فعّله من إعدادات الموقع في المتصفح، أو استعمل البحث اليدوي."
      : "تعذر تشغيل الكاميرا. استعمل البحث اليدوي.", "err");
  }
});

// ───── الشبكة والبدء ─────
function network() { $("net").hidden = navigator.onLine; render(); }
window.addEventListener("online", network);
window.addEventListener("offline", network);

applyTheme();
network();
if (secure) loadDb().then((m) => m.hasCashierSession()).then((ok) => ok && open()).catch(console.warn);
else if (sessionStorage.getItem(SESSION)) open();
