// Autentikasi panel /admin (hanya di server; jangan diimpor dari komponen client).
// - Passkey TIDAK disimpan sebagai teks: yang ada di kode hanya hash scrypt-nya.
//   Ganti passkey lewat env ADMIN_PASSKEY (teks) atau ADMIN_PASSKEY_HASH (hex scrypt, salt "vea-admin-v1").
// - Sesi = cookie httpOnly berisi waktu kedaluwarsa + tanda tangan HMAC (ADMIN_SECRET).
// - Percobaan login dibatasi: 5 kali salah -> dikunci 5 menit per IP (per instance server).
import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";

const SALT = "vea-admin-v1";
const DEFAULT_HASH = "9dfda1a0d441abfc560df39c33445073f272a504e1f31dd4f421f710e45fc09f";
export const COOKIE = "vea_admin";
export const SESSION_HOURS = 8;

function passkeyHash() {
  if (process.env.ADMIN_PASSKEY) return scryptSync(process.env.ADMIN_PASSKEY, SALT, 32).toString("hex");
  return (process.env.ADMIN_PASSKEY_HASH || DEFAULT_HASH).toLowerCase();
}
function secret() {
  // tanpa ADMIN_SECRET: diturunkan dari hash passkey supaya semua instance serverless sepakat
  return process.env.ADMIN_SECRET || createHash("sha256").update(`${passkeyHash()}:vea-session`).digest("hex");
}
const sign = (s) => createHmac("sha256", secret()).update(s).digest("base64url");

function same(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPasskey(input) {
  if (typeof input !== "string" || input.length === 0 || input.length > 200) return false;
  const h = scryptSync(input, SALT, 32).toString("hex");
  return same(h, passkeyHash());
}

export function createToken() {
  const exp = Date.now() + SESSION_HOURS * 3600 * 1000;
  const body = `v1.${exp}`;
  return `${body}.${sign(body)}`;
}

export function isValidToken(token) {
  if (typeof token !== "string") return false;
  const i = token.lastIndexOf(".");
  if (i < 0) return false;
  const body = token.slice(0, i);
  const sig = token.slice(i + 1);
  if (!same(sig, sign(body))) return false;
  const exp = Number(body.split(".")[1]);
  return Number.isFinite(exp) && exp > Date.now();
}

export function cookieOptions(maxAgeSec = SESSION_HOURS * 3600) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: maxAgeSec };
}

// ---- pembatas percobaan login ----
const tries = new Map(); // ip -> { n, until }
export function ipOf(req) {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}
export function lockedFor(ip) {
  const t = tries.get(ip);
  return t && t.until > Date.now() ? Math.ceil((t.until - Date.now()) / 1000) : 0;
}
export function noteFail(ip) {
  const t = tries.get(ip) || { n: 0, until: 0 };
  t.n += 1;
  if (t.n >= 5) {
    t.until = Date.now() + 5 * 60 * 1000;
    t.n = 0;
  }
  tries.set(ip, t);
}
export const noteOk = (ip) => tries.delete(ip);

// ---- penjaga untuk route API admin ----
// Mutasi wajib membawa header x-vea-admin (tidak bisa dikirim lintas situs tanpa izin CORS) + cookie sesi.
export function guard(req, { mutate = false } = {}) {
  if (!isValidToken(req.cookies.get(COOKIE)?.value)) return Response.json({ error: "Sesi habis. Masukkan passkey lagi." }, { status: 401 });
  if (mutate && req.headers.get("x-vea-admin") !== "1") return Response.json({ error: "Permintaan ditolak." }, { status: 403 });
  return null;
}
