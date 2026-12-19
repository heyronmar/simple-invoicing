import { createHmac, timingSafeEqual } from "node:crypto";

// Single admin login. Set ADMIN_EMAIL, ADMIN_PASSWORD and SESSION_SECRET to turn it on
// (the k8s deployment does); unset locally, so `pnpm dev` stays open.
const EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const PASSWORD = process.env.ADMIN_PASSWORD;
const SECRET = process.env.SESSION_SECRET;

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export const authEnabled = Boolean(EMAIL && PASSWORD && SECRET);

const sign = (value: string) => createHmac("sha256", SECRET!).update(value).digest("base64url");

function safeEqual(a: string, b: string) {
  const ha = createHmac("sha256", "cmp").update(a).digest();
  const hb = createHmac("sha256", "cmp").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function checkCredentials(email: string, password: string) {
  if (!authEnabled) return false;
  // Evaluate both so timing does not reveal which one was wrong.
  const emailOk = safeEqual(email.trim().toLowerCase(), EMAIL!);
  const passwordOk = safeEqual(password, PASSWORD!);
  return emailOk && passwordOk;
}

/** Token is "<expiry ms>.<signature>": nothing secret inside, tamper-proof via HMAC. */
export function createSessionToken() {
  const expires = String(Date.now() + SESSION_MAX_AGE * 1000);
  return `${expires}.${sign(expires)}`;
}

export function isValidSession(token: string | undefined) {
  if (!authEnabled || !token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || !safeEqual(signature, sign(expires))) return false;
  return Number(expires) > Date.now();
}
