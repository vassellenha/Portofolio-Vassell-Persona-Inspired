// Penyimpanan data untuk panel /admin (hanya server). Situs ini tanpa database: konten ada di file JSON.
//  - "local"   : `npm run dev` di komputer sendiri -> tulis langsung ke web/data + api/data (+ public/).
//  - "github"  : production dengan env GITHUB_TOKEN + GITHUB_REPO -> setiap simpan = 1 commit ke repo,
//                lalu Vercel/Render otomatis deploy ulang (data permanen, ada riwayatnya di Git).
//  - "readonly": production tanpa token (filesystem Vercel tidak bisa ditulis) -> hanya baca + ekspor.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import profileB from "../../data/profile.json";
import heistsB from "../../data/heists.json";
import confidantsB from "../../data/confidants.json";
import siteB from "../../data/site.json";
import playlistB from "../../public/music/playlist.json";

const ROOT = process.cwd(); // folder web/
const BRANCH = () => process.env.GITHUB_BRANCH || "main";
const REPO = () => process.env.GITHUB_REPO || "";
// prefix folder web di dalam repo (repo ini monorepo: web/ dan api/)
const WEB_IN_REPO = () => (process.env.GITHUB_WEB_DIR ?? "web").replace(/\/$/, "");
const API_IN_REPO = () => (process.env.GITHUB_API_DIR ?? "api").replace(/\/$/, "");

// koleksi yang boleh diubah -> file (relatif ke folder web) + salinan di api/
export const COLLECTIONS = {
  profile: { file: "data/profile.json", api: "data/profile.json", bundled: profileB },
  heists: { file: "data/heists.json", api: "data/heists.json", bundled: heistsB },
  confidants: { file: "data/confidants.json", api: "data/confidants.json", bundled: confidantsB },
  site: { file: "data/site.json", bundled: siteB },
  playlist: { file: "public/music/playlist.json", bundled: playlistB },
};

export function storageMode() {
  if (process.env.GITHUB_TOKEN && REPO()) return "github";
  if (process.env.VERCEL) return "readonly";
  return "local";
}

/* ---------- GitHub (Git Data API: beberapa file dalam satu commit) ---------- */
async function gh(p, init = {}) {
  const res = await fetch(`https://api.github.com/repos/${REPO()}${p}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: init.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return init.raw ? res.text() : res.json();
}
async function ghCommit(files, message) {
  const ref = await gh(`/git/ref/heads/${BRANCH()}`);
  const base = await gh(`/git/commits/${ref.object.sha}`);
  const tree = [];
  for (const f of files) {
    const blob = await gh("/git/blobs", { method: "POST", body: JSON.stringify({ content: Buffer.from(f.content).toString("base64"), encoding: "base64" }) });
    tree.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
  }
  const t = await gh("/git/trees", { method: "POST", body: JSON.stringify({ base_tree: base.tree.sha, tree }) });
  const c = await gh("/git/commits", { method: "POST", body: JSON.stringify({ message, tree: t.sha, parents: [ref.object.sha] }) });
  await gh(`/git/refs/heads/${BRANCH()}`, { method: "PATCH", body: JSON.stringify({ sha: c.sha }) });
  return c.sha;
}
const repoPath = (rel, api = false) => [api ? API_IN_REPO() : WEB_IN_REPO(), rel].filter(Boolean).join("/");

/* ---------- baca ---------- */
export async function readCollection(key) {
  const c = COLLECTIONS[key];
  if (!c) throw new Error("Koleksi tidak dikenal");
  const mode = storageMode();
  try {
    if (mode === "github") return JSON.parse(await gh(`/contents/${repoPath(c.file)}?ref=${BRANCH()}`, { raw: true }));
    if (mode === "local") return JSON.parse(await readFile(path.join(ROOT, c.file), "utf8"));
  } catch (e) {
    console.warn(`[admin] baca ${key} gagal, pakai salinan build:`, e?.message ?? e);
  }
  return structuredClone(c.bundled);
}
export async function readAll() {
  const out = {};
  for (const k of Object.keys(COLLECTIONS)) out[k] = await readCollection(k);
  return out;
}

/* ---------- validasi ringan (mencegah data rusak menimpa situs) ---------- */
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
export function validate(key, v) {
  const size = JSON.stringify(v ?? null).length;
  if (size > 900_000) return "Data terlalu besar.";
  switch (key) {
    case "profile":
      if (!isObj(v) || typeof v.name !== "string" || !v.name.trim()) return "Profil wajib punya nama.";
      for (const k of ["stats", "skills", "experience"]) if (v[k] != null && !Array.isArray(v[k])) return `"${k}" harus berupa daftar.`;
      return null;
    case "heists":
      if (!Array.isArray(v)) return "Proyek harus berupa daftar.";
      if (v.some((h) => !isObj(h) || typeof h.codename !== "string" || !h.codename.trim())) return "Setiap proyek wajib punya nama proyek.";
      return null;
    case "confidants":
      if (!Array.isArray(v) || v.some((c) => !isObj(c) || typeof c.name !== "string")) return "Social link harus daftar berisi nama.";
      return null;
    case "site":
      return isObj(v) ? null : "Pengaturan situs tidak valid.";
    case "playlist":
      if (!isObj(v) || !Array.isArray(v.tracks)) return "Playlist wajib punya daftar lagu (tracks).";
      if (v.tracks.some((t) => !isObj(t) || typeof t.file !== "string" || !t.file.trim() || /(^|\/)\.\.(\/|$)/.test(t.file))) return "Setiap lagu wajib punya nama file yang valid.";
      return null;
    default:
      return "Koleksi tidak dikenal.";
  }
}

/* ---------- tulis ---------- */
const pretty = (v) => `${JSON.stringify(v, null, 2)}\n`;

export async function writeCollection(key, value) {
  const c = COLLECTIONS[key];
  const mode = storageMode();
  if (mode === "readonly") throw Object.assign(new Error("Mode baca-saja: set GITHUB_TOKEN & GITHUB_REPO di Vercel untuk menyimpan dari production."), { status: 409 });
  const text = pretty(value);
  if (mode === "github") {
    const files = [{ path: repoPath(c.file), content: text }];
    if (c.api) files.push({ path: repoPath(c.api, true), content: text });
    const sha = await ghCommit(files, `admin: perbarui ${key}`);
    return { mode, commit: sha };
  }
  await writeFile(path.join(ROOT, c.file), text, "utf8");
  if (c.api) {
    try {
      await writeFile(path.join(ROOT, "..", "api", c.api), text, "utf8");
    } catch {}
  }
  return { mode };
}

/* ---------- unggah file (gambar / CV / musik) ---------- */
const UPLOAD = {
  image: { dir: "public/uploads", types: { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" }, max: 4 * 1024 * 1024 },
  cv: { dir: "public", fixed: "cv.pdf", types: { "application/pdf": "pdf" }, max: 4 * 1024 * 1024 },
  music: { dir: "public/music", types: { "audio/mpeg": "mp3", "audio/mp3": "mp3" }, max: 4 * 1024 * 1024 },
};
const slug = (s) =>
  String(s || "file")
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "file";

export async function saveUpload(kind, file) {
  const u = UPLOAD[kind];
  if (!u) throw Object.assign(new Error("Jenis unggahan tidak dikenal."), { status: 400 });
  const ext = u.types[file.type];
  if (!ext) throw Object.assign(new Error(`Tipe file tidak diizinkan (${file.type || "?"}).`), { status: 400 });
  if (file.size > u.max) throw Object.assign(new Error("File maksimal 4 MB."), { status: 400 });
  const name = u.fixed || `${slug(file.name)}-${Date.now().toString(36)}.${ext}`;
  const rel = `${u.dir}/${name}`;
  const buf = Buffer.from(await file.arrayBuffer());
  const mode = storageMode();
  if (mode === "readonly") throw Object.assign(new Error("Mode baca-saja: unggahan butuh GITHUB_TOKEN di production."), { status: 409 });
  if (mode === "github") await ghCommit([{ path: repoPath(rel), content: buf }], `admin: unggah ${name}`);
  else {
    await mkdir(path.join(ROOT, u.dir), { recursive: true });
    await writeFile(path.join(ROOT, rel), buf);
  }
  return { url: `/${rel.replace(/^public\//, "")}`, mode };
}
