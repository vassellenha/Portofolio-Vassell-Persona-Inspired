"use client";
// Easter egg Dark Hour. Rujukan: transisi Dark Hour P3R (layar menggelap, jam berduri & angka digital
// 23:59 / 11:59 PM melayang dari segala arah, detik merayap 56..59, semua berganti 00:00 AM lalu berubah hijau).
// Versi ini digambar sendiri (SVG + CSS). Bunyinya diambil dari klip referensi yang diberikan pemilik situs.
//  - Masuk : jam situs memasuki 00:00-00:59 (jam asli, atau diatur lewat jam menara) -> transisi ~4,6 dtk
//            -> Home khusus Dark Hour (DarkHome) menggantikan beranda, lagu "The Voice Someone Calls" di Jukebox.
//  - Keluar: hanya dengan menyetel jam lagi (HUD jam di kanan atas / tombol Jam Menara), atau jam lewat 01:00.
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSiteClock, isDarkHour } from "../lib/siteClock";
import { useX } from "../lib/useLang";
import { playSfx, sfxOutput, isSfxOn } from "../lib/sfx";
import { prefersReduced } from "../lib/prefs";
import { usePathname, useRouter } from "next/navigation";
import { sharedAudio, samePath, PORTFOLIO_SONG } from "../lib/bgm";

const loadHome = () => import("./DarkHome");
const DarkHome = dynamic(loadHome, { ssr: false });

export const DH_SONG = "/music/dark-hour.mp3";
const T_IN = { swap: 3250, green: 3450, home: 4150, end: 4900 };
const T_OUT = { swap: 1900, white: 2100, home: 2350, end: 3100 };

/* ---------- bunyi transisi (Web Audio, ikut tombol SFX) ---------- */
const sfxBuf = {};
function loadSfx(name) {
  if (sfxBuf[name]) return sfxBuf[name];
  sfxBuf[name] = fetch(`/sfx/${name}.mp3`).then((r) => r.arrayBuffer());
  return sfxBuf[name];
}
async function playDhSfx(name, vol = 0.9) {
  if (!isSfxOn()) return;
  const o = sfxOutput();
  if (!o) return;
  try {
    const raw = await loadSfx(name);
    const buf = await o.ctx.decodeAudioData(raw.slice(0));
    const s = o.ctx.createBufferSource();
    const g = o.ctx.createGain();
    g.gain.value = vol;
    s.buffer = buf;
    s.connect(g).connect(o.out);
    s.start();
  } catch {}
}

/* ---------- musik: Jukebox memutar "The Voice Someone Calls" selama Dark Hour ---------- */
function prefVol() {
  try {
    const p = JSON.parse(localStorage.getItem("p5:jukebox") || "{}");
    if (p && p.v === 2 && typeof p.vol === "number") return p.vol;
  } catch {}
  return 0.4;
}
function ramp(a, to, ms, done) {
  cancelAnimationFrame(a.__dhr);
  const from = a.volume;
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k < 1) a.__dhr = requestAnimationFrame(step);
    else done?.();
  };
  a.__dhr = requestAnimationFrame(step);
}
const bgmOff = () => {
  try {
    return sessionStorage.getItem("p5:bgm-off") === "1";
  } catch {
    return false;
  }
};
const music = {
  prev: null,
  // musik normal memudar saat transisi dimulai (di game musik berhenti, tinggal bunyi jam)
  hush() {
    const a = sharedAudio();
    if (!a) return;
    if (!samePath(a, DH_SONG)) this.prev = { src: a.src, time: a.currentTime || 0, play: !a.paused && !a.muted };
    if (!a.paused) ramp(a, 0, 500, () => a.pause());
  },
  // lagu Dark Hour masuk; tidak memaksa bila pengunjung sengaja mematikan musik
  start() {
    const a = sharedAudio();
    if (!a) return;
    if (!this.prev && !samePath(a, DH_SONG)) this.prev = { src: a.src, time: a.currentTime || 0, play: !a.paused && !a.muted };
    if (!samePath(a, DH_SONG)) a.src = DH_SONG;
    a.loop = true;
    if (bgmOff()) return;
    a.muted = false;
    a.volume = 0;
    a.play().then(() => ramp(a, prefVol(), 1600)).catch(() => {});
  },
  stop(fade = 600) {
    const a = sharedAudio();
    if (!a || !samePath(a, DH_SONG)) return;
    a.loop = false;
    this.wasOn = !a.paused;
    if (!a.paused) ramp(a, 0, fade, () => a.pause());
  },
  // kembali ke lagu sebelum Dark Hour, di detik yang sama
  restore() {
    const a = sharedAudio();
    const p = this.prev;
    this.prev = null;
    if (!a || !samePath(a, DH_SONG)) return; // pengunjung sudah memilih lagu lain di Jukebox: biarkan
    a.loop = false;
    const wasOn = this.wasOn;
    this.wasOn = false;
    // tanpa catatan lagu sebelumnya (mis. situs dibuka langsung saat Dark Hour): kembali ke lagu portofolio
    const src = p && p.src ? p.src : samePath(a, DH_SONG) ? PORTFOLIO_SONG : "";
    if (!src) return;
    if (samePath(a, DH_SONG) || a.src !== src) a.src = src;
    try {
      a.currentTime = p && p.src ? p.time : 0;
    } catch {}
    if (!((p && p.src && p.play) || wasOn) || bgmOff()) return;
    a.volume = 0;
    a.play().then(() => ramp(a, prefVol(), 1200)).catch(() => {});
  },
};

/* ---------- angka tujuh segmen (seperti jam digital di transisi P3R) ---------- */
const SEG = { a: "6,5 11,0 49,0 54,5 49,10 11,10", b: "55,6 60,11 60,44 55,49 50,44 50,11", c: "55,51 60,56 60,89 55,94 50,89 50,56", d: "6,95 11,90 49,90 54,95 49,100 11,100", e: "5,51 10,56 10,89 5,94 0,89 0,56", f: "5,6 10,11 10,44 5,49 0,44 0,11", g: "6,50 11,45 49,45 54,50 49,55 11,55" };
const DIG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
function Seg({ text, className = "" }) {
  let x = 0;
  const parts = [];
  for (const [i, ch] of [...text].entries()) {
    if (ch === ":") {
      parts.push(<g key={i}><rect x={x + 4} y="26" width="10" height="10" /><rect x={x + 4} y="66" width="10" height="10" /></g>);
      x += 22;
    } else if (ch === " ") x += 26;
    else {
      const on = DIG[ch] || "";
      parts.push(<g key={i} transform={`translate(${x} 0)`}>{on.split("").map((s) => <polygon key={s} points={SEG[s]} />)}</g>);
      x += 74;
    }
  }
  return (
    <svg className={`dht-seg ${className}`} viewBox={`-4 -2 ${x + 4} 104`} aria-hidden="true">
      <g transform="skewX(-8)">{parts}</g>
    </svg>
  );
}

const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
const pad = (n) => String(n).padStart(2, "0");

// Jam berduri: dua cincin, duri segitiga di tiap angka, angka Romawi menghadap pusat.
function SpikeClock({ min, hr }) {
  return (
    <svg viewBox="0 0 300 300" className="dht-clock">
      {Array.from({ length: 12 }, (_, i) => (
        <path key={`s${i}`} d="M150 1l7 17h-14z" className="dht-spike" transform={`rotate(${i * 30} 150 150)`} />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <path key={`m${i}`} d="M150 10l4 8h-8z" className="dht-spike is-sm" transform={`rotate(${i * 30 + 15} 150 150)`} />
      ))}
      <circle cx="150" cy="150" r="131" className="dht-ring" />
      <circle cx="150" cy="150" r="96" className="dht-ring is-thin" />
      {ROMAN.map((n, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const x = 150 + Math.sin(a) * 114;
        const y = 150 - Math.cos(a) * 114;
        return (
          <text key={n} x={x} y={y} textAnchor="middle" dominantBaseline="central" className="dht-roman" transform={`rotate(${i * 30} ${x} ${y})`}>
            {n}
          </text>
        );
      })}
      <path d="M150 150V70" className="dht-hand" style={{ transform: `rotate(${hr}deg)` }} />
      <path d="M150 158V28" className="dht-hand is-min" style={{ transform: `rotate(${min}deg)` }} />
      <circle cx="150" cy="150" r="6" className="dht-pin" />
    </svg>
  );
}

// Jam angka arab (sebagian keluar layar), seperti dial kedua di kiri atas referensi
function ArabDial({ min }) {
  return (
    <svg viewBox="0 0 300 300" className="dht-arab">
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 1) * 30 * Math.PI) / 180;
        return (
          <text key={i} x={150 + Math.sin(a) * 118} y={150 - Math.cos(a) * 118} textAnchor="middle" dominantBaseline="central">
            {i + 1}
          </text>
        );
      })}
      <path d="M150 150V30" className="dht-hand is-min" style={{ transform: `rotate(${min}deg)` }} />
    </svg>
  );
}

function Transition({ mode, onSwap, leave }) {
  // detik: in = 23:59:56 -> 00:00:00 ; out = 00:59:57 -> 01:00:00
  const [s, setS] = useState(mode === "in" ? 56 : 57);
  const [phase, setPhase] = useState(0); // 0 berjalan, 1 angka berganti, 2 warna berganti
  useEffect(() => {
    const ids = [];
    const at = (ms, fn) => ids.push(setTimeout(fn, ms));
    if (mode === "in") {
      at(700, () => setS(57));
      at(1500, () => setS(58));
      at(2400, () => setS(59));
      at(T_IN.swap, () => { setS(60); setPhase(1); });
      at(T_IN.green, () => setPhase(2));
      at(T_IN.home, () => onSwap());
    } else {
      at(650, () => setS(58));
      at(1300, () => setS(59));
      at(T_OUT.swap, () => { setS(60); setPhase(1); });
      at(T_OUT.white, () => setPhase(2));
      at(T_OUT.home, () => onSwap());
    }
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const turned = s >= 60;
  const h24 = mode === "in" ? (turned ? 0 : 23) : turned ? 1 : 0;
  const mi = turned ? 0 : 59;
  const sec = turned ? 0 : s;
  const h12 = h24 % 12 === 0 ? (mode === "in" && turned ? 0 : 12) : h24 % 12;
  const ampm = mode === "in" ? (turned ? "AM" : "PM") : "AM";
  const full = `${pad(h24)}:${pad(mi)}:${pad(sec)}`;
  const hm = `${pad(h24)}:${pad(mi)}`;
  const twelve = `${pad(h12)}${pad(mi)}`;
  // jarum menit merayap ke XII; jarum jam sedikit sebelum XII
  const minDeg = turned ? (mode === "in" ? 0 : 0) : -6 * (60 - sec) * 0.05;
  const hrDeg = mode === "in" ? (turned ? 0 : -1.5) : turned ? 30 : 29.5;
  const tone = mode === "in" ? (phase === 2 ? "is-green" : "") : phase === 2 ? "" : "is-green";

  return (
    <div className={`dht is-${mode} ${tone} ${phase >= 1 ? "is-turn" : ""} ${leave ? "is-leave" : ""}`} aria-hidden="true">
      <div className="dht-veil" />
      <div className="dht-cam">
        <div className="dht-p dht-arab-w"><ArabDial min={minDeg} /></div>
        <div className="dht-p dht-main"><SpikeClock min={minDeg} hr={hrDeg} /></div>
        <span className="dht-p dht-t1"><i>{"\\\\"}</i>{full}</span>
        <span className="dht-p dht-t2"><Seg text={twelve} /><small>{ampm}</small></span>
        <span className="dht-p dht-t3"><Seg text={hm} /></span>
        <span className="dht-p dht-t4">{hm}</span>
        <span className="dht-p dht-t5">{turned ? "000" : "998"}</span>
        <span className="dht-p dht-t6">{`${pad(h24)}'${pad(mi)}`}</span>
        <span className="dht-p dht-t7"><small>{ampm}</small>{twelve}</span>
        <span className="dht-p dht-t8"><Seg text={hm} /></span>
        <span className="dht-p dht-t9">{full}</span>
        {mode === "in" && (
          <span className="dht-fly" aria-hidden="true">
            {["7", "6", "5", "4", "3"].map((d, i) => (
              <b key={i} style={{ animationDelay: `${0.85 + i * 0.09}s`, top: `${8 + i * 17}%` }}>{d}</b>
            ))}
          </span>
        )}
      </div>
      <i className="dht-flash" />
    </div>
  );
}

export default function DarkHour() {
  const t = useSiteClock();
  const x = useX();
  const router = useRouter();
  const path = usePathname();
  const on = !!t && isDarkHour(t);
  const [show, setShow] = useState(false); // Home Dark Hour aktif
  const [trans, setTrans] = useState(null); // "in" | "out" | null
  const [toast, setToast] = useState(0);
  const [ended, setEnded] = useState(false);
  const st = useRef({ was: null, timers: [] });

  const later = (ms, fn) => st.current.timers.push(setTimeout(fn, ms));
  const clearAll = () => {
    st.current.timers.forEach(clearTimeout);
    st.current.timers = [];
  };

  // mesin keadaan tunggal: satu perubahan jam = satu transisi (tidak pernah dobel).
  // Jam situs adalah sistem luar (waktu + sessionStorage), jadi state diubah langsung di sini.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const S = st.current;
    if (!t) return; // jam situs belum terbaca (render pertama)
    if (S.was === null) {
      S.was = on;
      if (on) setShow(true); // dimuat tepat di Dark Hour: langsung masuk, tanpa transisi
      return;
    }
    if (S.was === on) return;
    S.was = on;
    clearAll();
    if (on) {
      music.hush();
      if (prefersReduced()) {
        setShow(true);
        return;
      }
      loadHome(); // muat halaman Dark Hour selagi transisi berjalan
      playDhSfx("darkhour-in");
      setTrans("in");
    } else {
      music.stop();
      if (prefersReduced()) {
        setShow(false);
        music.restore();
        return;
      }
      playDhSfx("darkhour-out", 0.8);
      setTrans("out");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, !!t]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => () => clearAll(), []);

  // siapkan bunyi & halaman Dark Hour saat jam menara dibuka (jalan masuk paling umum)
  useEffect(() => {
    const warm = () => {
      loadSfx("darkhour-in");
      loadHome();
    };
    window.addEventListener("p3:clock-open", warm);
    return () => window.removeEventListener("p3:clock-open", warm);
  }, []);

  // titik balik transisi (dipanggil Transition) -> ganti halaman di bawahnya, lalu transisi memudar
  const [leave, setLeave] = useState(false);
  const transRef = useRef(null);
  useEffect(() => {
    transRef.current = trans;
  }, [trans]);
  const fadeOut = () => {
    setLeave(true);
    later(760, () => {
      setTrans(null);
      setLeave(false);
    });
  };
  const swap = () => {
    if (trans === "in") setShow(true); // transisi baru memudar setelah halaman Dark Hour benar-benar tampil (onReady)
    else if (trans === "out") {
      setShow(false);
      setEnded(true);
      fadeOut();
      later(3800, () => setEnded(false));
    }
  };
  const homeReady = () => {
    if (transRef.current === "in") later(120, fadeOut);
  };

  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle("darkhour", show);
    if (show) {
      // tunggu layar judul/opening selesai supaya lagunya tidak tertimpa
      const go = () => (r.classList.contains("intro") ? later(800, go) : music.start());
      go();
    } else if (st.current.was === false) music.restore();
  }, [show]);

  // selama Dark Hour pengunjung tertahan di Home
  useEffect(() => {
    if (!show) return;
    if (path !== "/") router.push("/");
    const block = (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.protocol === "mailto:") return;
      if (u.pathname === "/" && (!u.hash || u.hash === "#home")) return;
      e.preventDefault();
      e.stopPropagation();
      playSfx("miss");
      setToast((n) => n + 1);
    };
    document.addEventListener("click", block, true);
    return () => document.removeEventListener("click", block, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, path]);

  return (
    <>
      {show && <DarkHome t={t} entering={trans === "in"} onReady={homeReady} />}
      {show && toast > 0 && (
        <p key={toast} className="dh-toast" role="alert">
          {x("Waktu berhenti. Setel jam untuk keluar dari Dark Hour.", "Time has stopped. Set the clock to leave the Dark Hour.")}
        </p>
      )}
      {ended && !show && (
        <p className="dh-ended" role="status">
          <b>01:00</b> {x("Dark Hour berakhir.", "The Dark Hour has ended.")}
        </p>
      )}
      {trans && <Transition key={trans} mode={trans} onSwap={swap} leave={leave} />}
    </>
  );
}
