"use client";
// Panel admin bergaya menu jeda P3R: daftar perintah miring besar di kiri (pilihan = bilah putih bertepi merah),
// panel isi berpotongan diagonal di kanan, kata latar raksasa, pil "Info", pita aksi bawah.
// Data: profile, heists (proyek), confidants (social link), playlist (jukebox), site (pengaturan situs).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Fields, Field, RawJson } from "./Editor";
import { AdminBg } from "./AdminLogin";

const SECTIONS = [
  { id: "status", label: "STATUS", info: "Ringkasan isi situs dan daftar hal yang perlu dilengkapi." },
  { id: "profil", label: "PROFIL", coll: "profile", info: "Nama, tagline, bio, email, CV, dan tautan sosial (Indonesia + English)." },
  { id: "proyek", label: "PROYEK", coll: "heists", info: "Tambah, ubah, urutkan, atau hapus proyek. Urutan di sini = urutan di situs." },
  { id: "skill", label: "SKILL", coll: "profile", sub: "skills", info: "Kelompok skill dan isinya (tab di menu Skill)." },
  { id: "stats", label: "STATS", coll: "profile", sub: "stats", info: "Social stats: level, nama peringkat, dan bukti tiap stat." },
  { id: "riwayat", label: "RIWAYAT", coll: "profile", sub: "experience", info: "Pengalaman kerja, organisasi, dan kompetisi (Mission Logs)." },
  { id: "social", label: "SOCIAL LINK", coll: "confidants", info: "Kartu teman di halaman Referensi: nama, peran, rank, arcana, link." },
  { id: "jukebox", label: "JUKEBOX", coll: "playlist", info: "Daftar lagu Jukebox. Lagu yang file-nya tidak ada otomatis disembunyikan." },
  { id: "sistem", label: "SISTEM", coll: "site", info: "Fitur on/off, bawaan pengunjung baru, mode perekrut, pengumuman, dan SEO." },
  { id: "data", label: "DATA", info: "Cadangkan (ekspor), pulihkan (impor), dan cara penyimpanan di production." },
];
const COLL_NAME = { profile: "Profil", heists: "Proyek", confidants: "Social Link", playlist: "Jukebox", site: "Sistem" };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default function AdminApp() {
  const [orig, setOrig] = useState(null);
  const [draft, setDraft] = useState(null);
  const [mode, setMode] = useState("");
  const [repo, setRepo] = useState(null);
  const [sec, setSec] = useState("status");
  const [raw, setRaw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [loadErr, setLoadErr] = useState("");

  const toast = useCallback((msg, tone = "ok") => {
    const id = Math.random();
    setToasts((t) => [...t, { id, msg, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/data", { cache: "no-store" }).catch(() => null);
    if (!r) return setLoadErr("Server tidak bisa dihubungi.");
    setLoadErr("");
    if (r.status === 401) return window.location.reload();
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) return setLoadErr(j?.error || "Gagal memuat data.");
    setOrig(j.data);
    setDraft(structuredClone(j.data));
    setMode(j.mode);
    setRepo(j.repo);
  }, []);

  useEffect(() => {
    document.documentElement.classList.add("is-admin");
    load(); // eslint-disable-line react-hooks/set-state-in-effect -- data diambil async dari server
  }, [load]);

  const dirty = useMemo(() => (orig && draft ? Object.keys(orig).filter((k) => !same(orig[k], draft[k])) : []), [orig, draft]);

  // peringatan bila menutup tab dengan perubahan belum disimpan
  useEffect(() => {
    const f = (e) => {
      if (dirty.length) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [dirty]);

  const api = useMemo(
    () => ({
      async upload(kind, file) {
        const fd = new FormData();
        fd.append("kind", kind);
        fd.append("file", file);
        const r = await fetch("/api/admin/upload", { method: "POST", headers: { "x-vea-admin": "1" }, body: fd });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          toast(j.error || "Gagal mengunggah.", "bad");
          return null;
        }
        toast(j.mode === "github" ? `Terunggah ${j.url} (aktif setelah deploy ulang)` : `Terunggah ${j.url}`);
        return j;
      },
    }),
    [toast]
  );

  const save = useCallback(
    async (keys) => {
      const list = (keys || dirty).filter((k) => dirty.includes(k));
      if (!list.length) return toast("Tidak ada perubahan.", "info");
      setBusy(true);
      for (const k of list) {
        const r = await fetch(`/api/admin/data/${k}`, { method: "PUT", headers: { "Content-Type": "application/json", "x-vea-admin": "1" }, body: JSON.stringify({ value: draft[k] }) });
        const j = await r.json().catch(() => ({}));
        if (r.status === 401) {
          setBusy(false);
          toast("Sesi habis. Masuk lagi.", "bad");
          return setTimeout(() => window.location.reload(), 1200);
        }
        if (!r.ok) {
          toast(`${COLL_NAME[k]}: ${j.error || "gagal disimpan"}`, "bad");
          continue;
        }
        setOrig((o) => ({ ...o, [k]: structuredClone(draft[k]) }));
        toast(j.mode === "github" ? `${COLL_NAME[k]} tersimpan (commit ${String(j.commit).slice(0, 7)}, situs deploy ulang)` : `${COLL_NAME[k]} tersimpan`);
      }
      setBusy(false);
    },
    [dirty, draft, toast]
  );

  const cur = SECTIONS.find((s) => s.id === sec);

  // Ctrl/Cmd+S = simpan bagian ini; ↑ ↓ di menu = pindah bagian
  useEffect(() => {
    const k = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save(cur?.coll ? [cur.coll] : undefined);
      }
      if (e.target.closest?.(".adm-menu") && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        const i = SECTIONS.findIndex((s) => s.id === sec);
        const n = SECTIONS[(i + (e.key === "ArrowDown" ? 1 : -1) + SECTIONS.length) % SECTIONS.length];
        setSec(n.id);
        setRaw(false);
        document.querySelector(`[data-sec="${n.id}"]`)?.focus();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [save, cur, sec]);

  const logout = async () => {
    if (dirty.length && !window.confirm("Ada perubahan belum disimpan. Tetap keluar?")) return;
    await fetch("/api/admin/logout", { method: "POST" });
    // muat penuh (bukan navigasi client) supaya kelas tampilan admin ikut lepas
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/";
  };

  // nilai yang diedit di bagian aktif + cara menyimpannya kembali ke draft
  const view = (() => {
    if (!draft || !cur?.coll) return null;
    if (cur.coll === "profile" && cur.sub) return { value: draft.profile[cur.sub] ?? [], set: (v) => setDraft((d) => ({ ...d, profile: { ...d.profile, [cur.sub]: v } })) };
    if (cur.coll === "profile") {
      const { stats, skills, experience, ...rest } = draft.profile;
      return { value: rest, set: (v) => setDraft((d) => ({ ...d, profile: { ...v, stats, skills, experience } })) };
    }
    return { value: draft[cur.coll], set: (v) => setDraft((d) => ({ ...d, [cur.coll]: v })) };
  })();

  return (
    <main className="adm">
      <AdminBg />
      <aside className="adm-side">
        <p className="adm-kick">VEA // COMMAND ROOM</p>
        <nav className="adm-menu" aria-label="Menu admin">
          {SECTIONS.map((s, i) => (
            <button key={s.id} type="button" data-sec={s.id} className={`adm-m ${s.id === sec ? "is-on" : ""}`} style={{ "--i": i }} onClick={() => { setSec(s.id); setRaw(false); }} aria-current={s.id === sec ? "page" : undefined}>
              <span>{s.label}</span>
              {s.coll && dirty.includes(s.coll) && <i className="adm-dot" aria-label="belum disimpan" />}
            </button>
          ))}
        </nav>
        <div className="adm-side-foot">
          <a className="adm-mini" href="/" target="_blank" rel="noreferrer">Lihat situs ↗</a>
          <button type="button" className="adm-mini is-red" onClick={logout}>Keluar</button>
        </div>
      </aside>

      <section className="adm-main" aria-live="polite">
        <span className="adm-ghost" aria-hidden="true">{cur.label}</span>
        <header className="adm-head">
          <h1>{cur.label}</h1>
          <span className={`adm-mode is-${mode}`} title={repo || ""}>
            {mode === "github" ? `GITHUB · ${repo}` : mode === "readonly" ? "BACA-SAJA" : mode ? "LOKAL" : "…"}
          </span>
        </header>
        <p className="adm-info"><span>Info</span>{cur.info}</p>

        {loadErr && <p className="adm-err">{loadErr} <button type="button" className="adm-mini" onClick={load}>Coba lagi</button></p>}
        {!draft && !loadErr && <p className="adm-loading">Memuat data…</p>}

        {draft && sec === "status" && <Status draft={draft} mode={mode} go={(id) => setSec(id)} />}
        {draft && sec === "data" && <DataTools draft={draft} setDraft={setDraft} reload={load} toast={toast} mode={mode} />}
        {draft && view && (
          <div className="adm-panel">
            <div className="adm-tools">
              <button type="button" className={`adm-tab ${!raw ? "is-on" : ""}`} onClick={() => setRaw(false)}>Form</button>
              <button type="button" className={`adm-tab ${raw ? "is-on" : ""}`} onClick={() => setRaw(true)}>JSON</button>
            </div>
            {raw ? (
              <RawJson key={`${sec}-raw`} value={view.value} onApply={(v) => { view.set(v); toast("JSON diterapkan. Jangan lupa simpan."); }} />
            ) : Array.isArray(view.value) ? (
              <Field k={cur.sub || cur.coll} value={view.value} onChange={view.set} api={api} path={cur.coll} />
            ) : (
              <Fields value={view.value} onChange={view.set} api={api} path={cur.coll} />
            )}
          </div>
        )}

        {draft && (
          <footer className="adm-bar">
            <span className="adm-bar-t">{dirty.length ? `Belum disimpan: ${dirty.map((k) => COLL_NAME[k]).join(", ")}` : "Semua tersimpan"}</span>
            {cur.coll && dirty.includes(cur.coll) && (
              <button type="button" className="adm-btn is-line" onClick={() => setDraft((d) => ({ ...d, [cur.coll]: structuredClone(orig[cur.coll]) }))}>Batalkan</button>
            )}
            <button type="button" className="adm-btn" disabled={busy || !dirty.length || mode === "readonly"} onClick={() => save(cur.coll ? [cur.coll] : undefined)}>
              {busy ? "Menyimpan…" : cur.coll ? "Simpan" : "Simpan semua"} <kbd>Ctrl S</kbd>
            </button>
          </footer>
        )}
      </section>

      <div className="adm-toasts">
        {toasts.map((t) => (
          <p key={t.id} className={`adm-toast is-${t.tone}`}>{t.msg}</p>
        ))}
      </div>
    </main>
  );
}

/* ---------- STATUS: ringkasan + daftar tugas (quest) ---------- */
function Status({ draft, mode, go }) {
  const { profile, heists, confidants, playlist, site } = draft;
  const done = heists.filter((h) => /selesai|done/i.test(h.status || "")).length;
  const quests = [];
  if (mode === "readonly") quests.push(["data", "Production baca-saja: set GITHUB_TOKEN & GITHUB_REPO di Vercel agar bisa menyimpan."]);
  confidants.forEach((c, i) => {
    if (/\[EDIT\]/.test(JSON.stringify(c))) quests.push(["social", `Social link #${i + 1} masih berisi placeholder [EDIT].`]);
    else if (!c.link) quests.push(["social", `Social link "${c.name}" belum punya link.`]);
  });
  heists.forEach((h) => {
    if (!h.demo && h.type !== "internal") quests.push(["proyek", `"${h.codename}" belum punya link demo.`]);
    if (!h.shotDesktop) quests.push(["proyek", `"${h.codename}" belum punya screenshot desktop.`]);
  });
  if (!profile.cv) quests.push(["profil", "CV belum diatur."]);
  if (site?.announcement?.on && !site.announcement.text) quests.push(["sistem", "Pengumuman aktif tapi teksnya kosong."]);
  const stats = [
    ["Proyek", heists.length, "proyek"],
    ["Selesai", done, "proyek"],
    ["Berjalan", heists.length - done, "proyek"],
    ["Social link", confidants.length, "social"],
    ["Lagu", playlist?.tracks?.length ?? 0, "jukebox"],
    ["Skill", (profile.skills || []).reduce((n, g) => n + (g.items?.length || 0), 0), "skill"],
  ];
  return (
    <div className="adm-status">
      <div className="adm-cards">
        {stats.map(([l, n, id]) => (
          <button key={l} type="button" className="adm-stat" onClick={() => go(id)}>
            <b>{n}</b>
            <span>{l}</span>
          </button>
        ))}
      </div>
      <h2 className="adm-h2">Quest <em>{quests.length}</em></h2>
      {quests.length ? (
        <ol className="adm-quests">
          {quests.map(([id, t], i) => (
            <li key={i}>
              <button type="button" onClick={() => go(id)}>
                <span className="adm-q-tag">{SECTIONS.find((s) => s.id === id)?.label}</span>
                {t}
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="adm-good">Semua lengkap. Tidak ada quest tersisa.</p>
      )}
      <h2 className="adm-h2">Pengaturan aktif</h2>
      <ul className="adm-flags">
        <li className={site?.features?.opening ? "is-on" : ""}>Opening</li>
        <li className={site?.features?.darkHour ? "is-on" : ""}>Dark Hour</li>
        <li className={site?.features?.jukebox ? "is-on" : ""}>Jukebox</li>
        <li className={site?.recruiterMode ? "is-on" : ""}>Mode perekrut</li>
        <li className={site?.openToWork ? "is-on" : ""}>Open to work</li>
        <li className={site?.announcement?.on ? "is-on" : ""}>Pengumuman</li>
      </ul>
    </div>
  );
}

/* ---------- DATA: ekspor / impor / info penyimpanan ---------- */
function DataTools({ draft, setDraft, reload, toast, mode }) {
  const exp = () => {
    const blob = new Blob([JSON.stringify({ app: "vea-portfolio", at: new Date().toISOString(), data: draft }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `vea-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const imp = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      const data = j.data || j;
      const keys = Object.keys(draft).filter((k) => k in data);
      if (!keys.length) throw new Error("tidak ada data yang dikenali");
      setDraft((d) => ({ ...d, ...Object.fromEntries(keys.map((k) => [k, data[k]])) }));
      toast(`Cadangan dimuat (${keys.length} bagian). Periksa lalu simpan.`);
    } catch (err) {
      toast(`Impor gagal: ${err.message}`, "bad");
    }
  };
  return (
    <div className="adm-data">
      <div className="adm-cmds">
        <button type="button" className="adm-cmd" onClick={exp}><span>Ekspor cadangan</span><em>JSON</em></button>
        <label className="adm-cmd">
          <span>Impor cadangan</span>
          <em>JSON</em>
          <input type="file" accept="application/json" hidden onChange={imp} />
        </label>
        <button type="button" className="adm-cmd" onClick={() => { reload(); toast("Data dimuat ulang dari server."); }}><span>Muat ulang dari server</span><em>RESET</em></button>
      </div>
      <h2 className="adm-h2">Penyimpanan</h2>
      <div className="adm-doc">
        <p>
          Mode sekarang: <b>{mode === "github" ? "GitHub (commit otomatis)" : mode === "readonly" ? "Baca-saja" : "Lokal (file JSON di komputer)"}</b>
        </p>
        <p>Situs ini tanpa database. Di lokal, tombol Simpan menulis ke <code>web/data</code> dan <code>api/data</code>; lalu commit &amp; push seperti biasa.</p>
        <p>Agar bisa menyimpan langsung dari situs live, tambahkan Environment Variables di Vercel lalu redeploy:</p>
        <pre>{`GITHUB_TOKEN   = token fine-grained (Contents: Read & write, hanya repo ini)
GITHUB_REPO    = vassellenha/Portofolio-Vassell-Persona-Inspired
GITHUB_BRANCH  = main
ADMIN_SECRET   = string acak panjang (kunci tanda tangan sesi)
ADMIN_PASSKEY  = (opsional) passkey baru`}</pre>
        <p>Setiap simpan menjadi satu commit, lalu Vercel dan Render otomatis deploy ulang (±1–2 menit).</p>
      </div>
    </div>
  );
}
