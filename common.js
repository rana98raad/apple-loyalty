import config from "../config.js";

export function applyTheme() {
  const root = document.documentElement.style;
  const c = config.colors;
  root.setProperty("--primary", c.primary);
  root.setProperty("--primary-dark", c.primaryDark);
  root.setProperty("--gold", c.gold);
  root.setProperty("--cream", c.cream);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", c.primary);
  document.querySelectorAll("[data-shop]").forEach((el) => (el.textContent = config.shopName));
  document.querySelectorAll("[data-reward]").forEach((el) => (el.textContent = config.rewardText));
}

export function renderStamps(container, count) {
  const total = config.stampsRequired;
  container.replaceChildren(
    ...Array.from({ length: total }, (_, i) => {
      const slot = document.createElement("div");
      slot.className = "slot" + (i < count ? " filled" : "") + (i === total - 1 ? " last" : "");
      slot.textContent = i < count ? config.stampIcon : i === total - 1 ? "🎁" : String(i + 1);
      return slot;
    })
  );
  container.setAttribute("aria-label", `${count} من ${total} أختام`);
}

// رقم البطاقة: PREFIX-XXXX-XXXX-XXXX وآخر خانة للتحقق من أخطاء الكتابة اليدوية
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function checkChar(body) {
  let sum = 0;
  [...body].forEach((ch, i) => (sum += ALPHABET.indexOf(ch) * (2 * i + 1)));
  return ALPHABET[sum % 32];
}

const format = (s) => `${config.idPrefix}-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;

export function generateId() {
  const bytes = crypto.getRandomValues(new Uint8Array(11));
  const body = [...bytes].map((b) => ALPHABET[b % 32]).join("");
  return format(body + checkChar(body));
}

// يقبل الأحرف الصغيرة وبدون شرطات ويرجع null إذا كان الرقم خاطئاً
export function normalizeId(input) {
  let s = String(input).toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (s.startsWith(config.idPrefix) && s.length === config.idPrefix.length + 12) {
    s = s.slice(config.idPrefix.length);
  }
  s = s.replace(/O/g, "0").replace(/[IL]/g, "1");
  if (s.length !== 12 || [...s].some((ch) => !ALPHABET.includes(ch))) return null;
  return checkChar(s.slice(0, 11)) === s[11] ? format(s) : null;
}
