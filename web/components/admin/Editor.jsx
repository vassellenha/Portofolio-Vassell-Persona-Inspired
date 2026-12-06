"use client";
// Editor data generik untuk panel admin: membaca bentuk data (teks, angka, ya/tidak, daftar, objek)
// lalu menampilkan input yang sesuai. Jadi field baru di JSON otomatis bisa diedit tanpa ubah kode.
import { useRef, useState } from "react";

// label ramah untuk nama field (selebihnya nama field dirapikan otomatis)
const LABEL = {
  name: "Nama", nickname: "Nama panggilan", title: "Gelar / jabatan", tagline: "Tagline", bio: "Bio", university: "Kampus",
  email: "Email", cv: "File CV", links: "Tautan sosial", github: "GitHub", linkedin: "LinkedIn", instagram: "Instagram",
  en: "Versi English", group: "Kelompok", items: "Isi", key: "Nama stat", level: "Level", max: "Level maks", rank: "Peringkat",
  ranks: "Nama tiap peringkat", skill: "Keterangan", evidence: "Bukti / pengalaman", role: "Peran", org: "Organisasi",
  period: "Periode", desc: "Deskripsi", kind: "Jenis", year: "Tahun", short: "Nama singkat", codename: "Nama proyek",
  target: "Deskripsi singkat", loot: "Stack / teknologi", status: "Status", link: "Link kode (GitHub)", code: "Kode",
  category: "Kategori", type: "Tipe", demo: "Link live demo", team: "Tim", problem: "Tantangan", solution: "Solusi",
  features: "Fitur utama", contrib: "Kontribusi saya", outcome: "Hasil", shotDesktop: "Screenshot desktop",
  shotMobile: "Screenshot HP", award: "Penghargaan", arcana: "Arcana", arcanaNo: "Nomor arcana", tracks: "Daftar lagu",
  artist: "Artis", file: "Nama file", duration: "Durasi (m:ss)", cover: "Cover", intro: "Lagu pembuka (opening)", cue: "Detik mulai di lagu",
  features_site: "Fitur", opening: "Layar judul & opening", darkHour: "Easter egg Dark Hour", jukebox: "Jukebox musik",
  recruiterMode: "Mode perekrut", openToWork: "Status open to work", defaults: "Bawaan pengunjung baru", music: "Musik",
  sfx: "Efek suara", lang: "Bahasa", theme: "Tema", announcement: "Pengumuman", on: "Tampilkan", text: "Teks (Indonesia)",
  seo: "SEO", description: "Deskripsi", heists: "Daftar proyek", confidants: "Daftar teman", skills: "Kelompok skill",
  stats: "Social stats", experience: "Riwayat",
};
const HINT = {
  loot: "Satu teknologi per baris. Logo muncul otomatis untuk teknologi yang dikenal.",
  demo: "URL lengkap, mis. https://proyek.vercel.app. Kosongkan bila belum ada.",
  link: "URL repo GitHub. Kosongkan bila privat.",
  period: "Contoh: Agu – Okt 2026",
  shotDesktop: "Gambar tampilan laptop. Unggah atau tulis path, mis. /projects/nama/desktop.jpg",
  shotMobile: "Gambar tampilan HP (opsional).",
  recruiterMode: "Lewati layar judul & opening, musik mati: pengunjung langsung melihat portofolio.",
  opening: "Matikan untuk langsung membuka portofolio tanpa layar judul.",
  file: "Nama file di folder public/music, mis. lagu.mp3. Unggah untuk menambah lagu (maks 4 MB).",
  cue: "Detik di lagu pembuka saat kaca pecah. Ubah hanya bila mengganti lagu opening.",
  cv: "Path CV. Tombol unggah mengganti /cv.pdf.",
  level: "Angka 1 sampai level maks.",
  link_confidant: "URL portofolio teman.",
  announcement: "Pita info kecil di bawah header (mis. \"Open to work mulai Januari 2027\").",
};
const LONG = new Set(["bio", "desc", "target", "problem", "solution", "outcome", "skill", "description", "text", "_readme"]);
const OPTIONS = {
  type: ["web", "internal", "game", "mobile", "lainnya"],
  music: ["off", "on"],
  sfx: ["on", "off"],
  lang: ["id", "en"],
  theme: ["dark", "light", "system"],
  kind: ["internship", "work", "organization", "competition", "education", "volunteer"],
};
const UPLOADS = { shotDesktop: "image", shotMobile: "image", cover: "image", image: "image", cv: "cv" };
const TITLE_KEYS = ["codename", "name", "title", "key", "group", "role", "file"];

const pretty = (k) => LABEL[k] ?? String(k).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").replace(/^./, (c) => c.toUpperCase());
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

export function blank(v) {
  if (Array.isArray(v)) return [];
  if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)]));
  if (typeof v === "number") return 0;
  if (typeof v === "boolean") return false;
  return "";
}

function Upload({ kind, onDone, api }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const accept = kind === "cv" ? "application/pdf" : kind === "music" ? "audio/mpeg" : "image/png,image/jpeg,image/webp,image/gif";
  return (
    <>
      <input ref={ref} type="file" accept={accept} hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        setBusy(true);
        const out = await api.upload(kind, f);
        setBusy(false);
        if (out) onDone(out.url);
      }} />
      <button type="button" className="adm-mini" onClick={() => ref.current?.click()} disabled={busy}>
        {busy ? "Mengunggah…" : "Unggah"}
      </button>
    </>
  );
}

function StrList({ value, onChange }) {
  const set = (i, v) => onChange(value.map((x, j) => (j === i ? v : x)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const n = value.slice();
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <div className="adm-strlist">
      {value.map((v, i) => (
        <div key={i} className="adm-strrow">
          <span className="adm-idx">{i + 1}</span>
          <input className="adm-in" value={v ?? ""} onChange={(e) => set(i, e.target.value)} />
          <button type="button" className="adm-ico" onClick={() => move(i, -1)} aria-label="Naikkan">↑</button>
          <button type="button" className="adm-ico" onClick={() => move(i, 1)} aria-label="Turunkan">↓</button>
          <button type="button" className="adm-ico is-del" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Hapus">✕</button>
        </div>
      ))}
      <button type="button" className="adm-add" onClick={() => onChange([...value, ""])}>+ Tambah baris</button>
    </div>
  );
}

function ObjList({ value, onChange, api, path }) {
  const [open, setOpen] = useState(() => new Set());
  const toggle = (i) => setOpen((s) => {
    const n = new Set(s);
    n.has(i) ? n.delete(i) : n.add(i);
    return n;
  });
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const n = value.slice();
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
    setOpen((s) => new Set([...s].map((x) => (x === i ? j : x === j ? i : x))));
  };
  const add = () => {
    const t = value.length ? blank(value[0]) : {};
    if ("codename" in t) t.codename = "Proyek baru";
    if ("name" in t && !t.name) t.name = "Baru";
    onChange([...value, t]);
    setOpen((s) => new Set(s).add(value.length));
  };
  const title = (o) => {
    for (const k of TITLE_KEYS) if (typeof o?.[k] === "string" && o[k].trim()) return o[k];
    return "(tanpa judul)";
  };
  return (
    <div className="adm-objlist">
      {value.map((o, i) => (
        <section key={i} className={`adm-card ${open.has(i) ? "is-open" : ""}`}>
          <header className="adm-card-h">
            <button type="button" className="adm-card-t" onClick={() => toggle(i)} aria-expanded={open.has(i)}>
              <b>{String(i + 1).padStart(2, "0")}</b>
              <span>{title(o)}</span>
              {typeof o?.status === "string" && o.status && <em>{o.status}</em>}
            </button>
            <div className="adm-card-a">
              <button type="button" className="adm-ico" onClick={() => move(i, -1)} aria-label="Naikkan">↑</button>
              <button type="button" className="adm-ico" onClick={() => move(i, 1)} aria-label="Turunkan">↓</button>
              <button type="button" className="adm-ico" onClick={() => {
                onChange([...value.slice(0, i + 1), structuredClone(o), ...value.slice(i + 1)]);
              }} aria-label="Duplikat">⧉</button>
              <button type="button" className="adm-ico is-del" onClick={() => {
                if (window.confirm(`Hapus "${title(o)}"?`)) onChange(value.filter((_, j) => j !== i));
              }} aria-label="Hapus">✕</button>
            </div>
          </header>
          {open.has(i) && (
            <div className="adm-card-b">
              <Fields value={o} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} api={api} path={`${path}.${i}`} />
            </div>
          )}
        </section>
      ))}
      <button type="button" className="adm-add" onClick={add}>+ Tambah</button>
    </div>
  );
}

export function Field({ k, value, onChange, api, path = "" }) {
  const friend = path.startsWith("confidants");
  const label = friend && k === "link" ? "Link portofolio teman" : k === "features" && isObj(value) ? "Fitur situs" : pretty(k);
  const hint = friend && k === "link" ? HINT.link_confidant : HINT[k];
  const id = `f-${path}-${k}`.replace(/[^a-zA-Z0-9-]/g, "-");
  if (typeof value === "boolean") {
    return (
      <div className="adm-f is-bool">
        <label className="adm-switch" htmlFor={id}>
          <input id={id} type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
          <i aria-hidden="true" />
          <span>{label}</span>
        </label>
        {hint && <small className="adm-hint">{hint}</small>}
      </div>
    );
  }
  if (Array.isArray(value)) {
    const strings = value.every((x) => typeof x === "string" || x == null);
    return (
      <div className="adm-f is-wide">
        <p className="adm-lbl">{label} <em>{value.length}</em></p>
        {hint && <small className="adm-hint">{hint}</small>}
        {strings ? <StrList value={value} onChange={onChange} /> : <ObjList value={value} onChange={onChange} api={api} path={`${path}.${k}`} />}
      </div>
    );
  }
  if (isObj(value)) {
    return (
      <div role="group" aria-label={k === "en" ? "Versi English" : label} className={`adm-group ${k === "en" ? "is-en" : ""}`}>
        <p className="adm-legend">{k === "en" ? "EN · Versi English" : label}</p>
        {hint && <small className="adm-hint">{hint}</small>}
        <Fields value={value} onChange={onChange} api={api} path={`${path}.${k}`} />
      </div>
    );
  }
  if (typeof value === "number") {
    return (
      <div className="adm-f">
        <label className="adm-lbl" htmlFor={id}>{label}</label>
        <input id={id} className="adm-in" type="number" step="any" value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} />
        {hint && <small className="adm-hint">{hint}</small>}
      </div>
    );
  }
  const str = value ?? "";
  const long = LONG.has(k) || str.length > 90;
  const up = UPLOADS[k] || (k === "file" && /\.mp3$|^$/i.test(str) && path.includes("tracks") ? "music" : null);
  const opts = OPTIONS[k];
  return (
    <div className={`adm-f ${long ? "is-wide" : ""}`}>
      <label className="adm-lbl" htmlFor={id}>{label}</label>
      <div className="adm-row">
        {opts ? (
          <select id={id} className="adm-in" value={str} onChange={(e) => onChange(e.target.value)}>
            {!opts.includes(str) && <option value={str}>{str || "—"}</option>}
            {opts.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        ) : long ? (
          <textarea id={id} className="adm-in" rows={Math.min(8, Math.max(3, Math.ceil(str.length / 70)))} value={str} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <input id={id} className="adm-in" value={str} onChange={(e) => onChange(e.target.value)} />
        )}
        {up && <Upload kind={up} api={api} onDone={(url) => onChange(up === "music" ? url.split("/").pop() : url)} />}
        {/^https?:\/\//.test(str) && (
          <a className="adm-mini" href={str} target="_blank" rel="noreferrer">Buka</a>
        )}
      </div>
      {up === "image" && str && <img className="adm-thumb" src={str} alt="" />}
      {hint && <small className="adm-hint">{hint}</small>}
    </div>
  );
}

export function Fields({ value, onChange, api, path = "", omit = [] }) {
  if (!isObj(value)) return null;
  return (
    <div className="adm-fields">
      {Object.entries(value)
        .filter(([k]) => !omit.includes(k) && k !== "_readme")
        .map(([k, v]) => (
          <Field key={k} k={k} value={v} api={api} path={path} onChange={(nv) => onChange({ ...value, [k]: nv })} />
        ))}
    </div>
  );
}

// Mode JSON mentah untuk pengguna mahir (divalidasi sebelum diterapkan)
export function RawJson({ value, onApply }) {
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));
  const [err, setErr] = useState("");
  return (
    <div className="adm-raw">
      <textarea className="adm-in adm-code" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} rows={22} />
      <div className="adm-row">
        <button type="button" className="adm-btn is-line" onClick={() => {
          try {
            onApply(JSON.parse(text));
            setErr("");
          } catch (e) {
            setErr(`JSON tidak valid: ${e.message}`);
          }
        }}>Terapkan JSON</button>
        {err && <span className="adm-err">{err}</span>}
      </div>
    </div>
  );
}
