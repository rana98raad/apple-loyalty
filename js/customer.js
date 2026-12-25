import config from "../config.js";
import qrcode from "../vendor/qrcode.mjs";
import { applyTheme, renderStamps, generateId, normalizeId } from "./common.js";

const $ = (id) => document.getElementById(id);
const ID_KEY = `loyalty:${config.firebaseConfig.projectId}:${config.idPrefix}:id`;
const DATA_KEY = ID_KEY + ":data";
const STALE = "أنت بدون إنترنت أو لم تكتمل المزامنة: قد تكون الأختام المعروضة غير محدثة. الرمز يعمل وتستطيع عرضه للكاشير.";

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
};

function banner(text, type = "") {
  $("banner").hidden = !text;
  $("banner").textContent = text;
  $("banner").className = "banner " + type;
}

function show(data) {
  const stamps = data?.stamps ?? 0;
  const left = Math.max(config.stampsRequired - stamps, 0);
  renderStamps($("stamps"), stamps);
  $("ready").hidden = left > 0;
  $("status").textContent = `${stamps} من ${config.stampsRequired}` + (left ? ` — باقي ${left}` : "");
  $("redeemed").textContent = data?.totalRedeemed ? `هدايا استلمتها: ${data.totalRedeemed}` : "";
}

// 1) عرض فوري من التخزين المحلي، قبل أي اتصال
applyTheme();
document.title = `بطاقة ${config.shopName}`;

let id = normalizeId(store.get(ID_KEY) || "");
let saved = true;
if (!id) { id = generateId(); saved = store.set(ID_KEY, id); }

const qr = qrcode(0, "M");
qr.addData(id);
qr.make();
$("qr").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
$("code").textContent = id;

let cached = null;
try { cached = JSON.parse(store.get(DATA_KEY)); } catch {}
show(cached);
if (!navigator.onLine) banner(STALE);
if (!saved) banner("المتصفح يمنع الحفظ (ربما وضع التصفح الخفي). ستضيع البطاقة عند إغلاقها.", "err");

navigator.storage?.persist?.().catch(() => {});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(console.warn);

// 2) المزامنة عند توفر الإنترنت
let started = false;
async function sync() {
  if (started || !navigator.onLine) return;
  started = true;
  try {
    const db = await import("./db.js");
    db.watchCustomer(id, (data, fromCache) => {
      if (data) {
        const slim = { stamps: data.stamps, totalRedeemed: data.totalRedeemed };
        if (!fromCache) store.set(DATA_KEY, JSON.stringify(slim));
        show(slim);
      }
      if (saved) banner(fromCache ? STALE : "");
    }, (err) => {
      console.error(err);
      started = false;
      banner("تعذرت المزامنة مع الخادم. الرمز يعمل، حاول لاحقاً.", "err");
    });
    await db.ensureCustomer(id);
  } catch (err) {
    console.error(err);
    started = false;
    banner(STALE);
  }
}

window.addEventListener("online", () => (started ? banner("") : sync()));
window.addEventListener("offline", () => banner(STALE));
sync();
