"use client";
// Layar masuk panel admin bergaya P3R: "Command Room" asrama S.E.E.S., latar biru bawah air,
// panel berpotongan miring, kursor pilihan putih bertepi merah. Passkey diperiksa di server.
import { useEffect, useRef, useState } from "react";

export default function AdminLogin() {
  const [pk, setPk] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);
  const input = useRef(null);

  useEffect(() => {
    document.documentElement.classList.add("is-admin");
    input.current?.focus();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!pk || busy) return;
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passkey: pk }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        window.location.reload();
        return;
      }
      setErr(j.error || "Gagal masuk.");
      setShake((n) => n + 1);
      setPk("");
      input.current?.focus();
    } catch {
      setErr("Server tidak bisa dihubungi.");
    }
    setBusy(false);
  };

  return (
    <main className="adm-login">
      <AdminBg />
      <div className="adm-login-l">
        <p className="adm-kick">VEA // ADMIN</p>
        <h1 className="adm-giant">
          <span>COMMAND</span>
          <span>ROOM</span>
        </h1>
        <p className="adm-sub">Ruang kendali portofolio. Masukkan passkey untuk melanjutkan.</p>
      </div>
      <form key={shake} className={`adm-login-box ${shake ? "is-shake" : ""}`} onSubmit={submit}>
        <p className="adm-login-h">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5zM12 15v2" /></svg>
          PASSKEY
        </p>
        <label className="adm-pk">
          <span className="sr-only">Passkey</span>
          <input ref={input} type={show ? "text" : "password"} value={pk} onChange={(e) => setPk(e.target.value)} autoComplete="current-password" placeholder="••••••••••" spellCheck={false} />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Sembunyikan passkey" : "Tampilkan passkey"}>
            {show ? "SEMBUNYI" : "LIHAT"}
          </button>
        </label>
        {err && <p className="adm-err" role="alert">{err}</p>}
        <button type="submit" className="adm-cmd" disabled={busy || !pk}>
          <span>{busy ? "Memeriksa…" : "Masuk"}</span>
          <em>ENTER</em>
        </button>
        {/* muat penuh (bukan Link) supaya tampilan situs normal kembali */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="adm-back" href="/">← Kembali ke situs</a>
      </form>
    </main>
  );
}

export function AdminBg() {
  return (
    <div className="adm-bg" aria-hidden="true">
      <i className="adm-shaft" />
      <i className="adm-shaft is-b" />
      <span className="adm-bub">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i * 1.3)}s`, width: `${6 + (i % 4) * 5}px`, height: `${6 + (i % 4) * 5}px`, animationDuration: `${9 + (i % 5) * 2}s` }} />
        ))}
      </span>
    </div>
  );
}
