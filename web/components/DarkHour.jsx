"use client";
// Easter egg Dark Hour. Rujukan: transisi Dark Hour P3R (layar menggelap, jam & angka digital
// melayang menghitung 23:59:5x, jarum menyentuh XII, semua berubah hijau di 00:00). Versi ini digambar sendiri.
//  - Masuk: saat jam situs memasuki 00:00-00:59 (jam asli, atau diatur lewat jam menara) -> animasi jam ~2,6 dtk,
//    lalu seluruh situs berwarna hijau (warna dibelokkan, kecerahan dipertahankan supaya teks tetap terbaca).
//  - Keluar: Dark Hour di game berakhir sendiri saat jam lewat 01:00. Di sini tombol jelas di bawah layar
//    "Kembali ke waktu normal" (atau Esc) memutar jam maju ke 01:00, hijau surut, waktu kembali normal.
import { useEffect, useRef, useState } from "react";
import { useSiteClock, isDarkHour, setOffset, getOffset, siteNow } from "../lib/siteClock";
import { useX } from "../lib/useLang";
import { playSfx } from "../lib/sfx";
import { prefersReduced } from "../lib/prefs";
import { usePathname, useRouter } from "next/navigation";
import { sharedAudio } from "../lib/bgm";

const DH_SONG = "/music/dark-hour.mp3";

// Partikel hijau melayang naik (seperti udara saat Dark Hour), digambar di satu canvas ringan.
function Spores() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || prefersReduced()) return;
    const ctx = c.getContext("2d");
    let w = 0;
    let h = 0;
    let raf = 0;
    const fit = () => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      w = c.width = innerWidth * d;
      h = c.height = innerHeight * d;
    };
    fit();
    const P = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 2.2, v: 0.00025 + Math.random() * 0.0007, s: Math.random() * 6.28, a: 0.25 + Math.random() * 0.6 }));
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of P) {
        p.y -= p.v;
        p.s += 0.01;
        if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        const px = (p.x + Math.sin(p.s) * 0.01) * w;
        const py = p.y * h;
        const g = ctx.createRadialGradient(px, py, 0, px, py, p.r * 4);
        g.addColorStop(0, `rgba(170,255,190,${p.a})`);
        g.addColorStop(0.35, `rgba(26,255,102,${p.a * 0.55})`);
        g.addColorStop(1, "rgba(26,255,102,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, p.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("resize", fit);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
    };
  }, []);
  return <canvas ref={ref} className="dh-spores" aria-hidden="true" />;
}

// Musik Dark Hour: musik yang sedang main memudar, lagu Dark Hour masuk; saat keluar dibalikkan.
function useDarkMusic(active) {
  const st = useRef({ a: null, resume: false });
  useEffect(() => {
    const S = st.current;
    const shared = sharedAudio();
    if (active) {
      let off = false;
      try { off = sessionStorage.getItem("p5:bgm-off") === "1"; } catch {}
      S.resume = !!shared && !shared.paused;
      if (shared && !shared.paused) shared.pause();
      if (off) return;
      const a = new Audio(DH_SONG);
      a.loop = true;
      a.volume = 0;
      S.a = a;
      a.play().catch(() => {});
      let v = 0;
      const id = setInterval(() => {
        v = Math.min(0.42, v + 0.03);
        a.volume = v;
        if (v >= 0.42) clearInterval(id);
      }, 80);
      return () => clearInterval(id);
    }
    if (S.a) {
      const a = S.a;
      S.a = null;
      const id = setInterval(() => {
        a.volume = Math.max(0, a.volume - 0.04);
        if (a.volume <= 0.01) { clearInterval(id); a.pause(); }
      }, 60);
    }
    if (S.resume && shared) {
      S.resume = false;
      shared.play().catch(() => {});
    }
  }, [active]);
}

const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
const FLOAT = [[8, 14, -14, 3.6], [62, 8, 10, 2.4], [74, 62, -8, 5], [12, 70, 6, 2.8], [40, 84, -4, 1.8], [84, 30, 16, 2], [28, 34, -20, 1.5]];
const pad = (n) => String(n).padStart(2, "0");

function Transition({ mode, onDone }) {
  // mode "in": 23:59:56 -> 00:00:00 lalu hijau. mode "out": 00:59:56 -> 01:00:00 lalu biru.
  const [sec, setSec] = useState(56);
  const [flip, setFlip] = useState(false);
  useEffect(() => {
    const ids = [];
    [1, 2, 3, 4].forEach((k) => ids.push(setTimeout(() => { setSec(56 + k); playSfx("move"); }, k * 420)));
    ids.push(setTimeout(() => { setFlip(true); playSfx(mode === "in" ? "secret" : "open"); }, 1700));
    ids.push(setTimeout(onDone, 2700));
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const h0 = mode === "in" ? 23 : 0;
  const s = sec % 60;
  const h = sec >= 60 ? (mode === "in" ? 0 : 1) : h0;
  const m = sec >= 60 ? 0 : 59;
  const time = `${pad(h)}:${pad(m)}:${pad(s)}`;
  const ang = sec >= 60 ? 0 : -6 * (60 - sec) * 0.08; // jarum menit merayap ke XII
  return (
    <div className={`dht ${flip ? "is-flip" : ""} is-${mode}`} aria-hidden="true">
      {FLOAT.map(([x, y, r, sz], i) => (
        <span key={i} className="dht-num" style={{ left: `${x}%`, top: `${y}%`, rotate: `${r}deg`, fontSize: `${sz}rem`, animationDelay: `${i * 0.08}s` }}>
          {time}
        </span>
      ))}
      <svg viewBox="0 0 300 300" className="dht-clock">
        <circle cx="150" cy="150" r="128" className="dht-ring" />
        <circle cx="150" cy="150" r="104" className="dht-ring is-thin" />
        {ROMAN.map((n, i) => {
          const a = (i * 30 * Math.PI) / 180;
          return (
            <text key={n} x={150 + Math.sin(a) * 116} y={150 - Math.cos(a) * 116} textAnchor="middle" dominantBaseline="central" className="dht-roman" transform={`rotate(${i * 30} ${150 + Math.sin(a) * 116} ${150 - Math.cos(a) * 116})`}>
              {n}
            </text>
          );
        })}
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M150 14l5 12h-10z" className="dht-spike" transform={`rotate(${i * 30 + 15} 150 150)`} />
        ))}
        <path d="M150 150V60" className="dht-hand" transform={`rotate(${mode === "in" ? ang : 0} 150 150)`} />
        <path d="M150 150V40" className="dht-hand is-min" transform={`rotate(${ang * 0.4} 150 150)`} />
        <circle cx="150" cy="150" r="7" className="dht-pin" />
      </svg>
      <span className="dht-big">{time.slice(0, 5)}</span>
    </div>
  );
}

export default function DarkHour() {
  const t = useSiteClock();
  const x = useX();
  const router = useRouter();
  const path = usePathname();
  const [toast, setToast] = useState(0);
  const [ended, setEnded] = useState(false);
  const on = !!t && isDarkHour(t);
  const was = useRef(null);
  const [trans, setTrans] = useState(null); // "in" | "out" | null
  const [show, setShow] = useState(false); // lapisan hijau aktif

  useEffect(() => {
    if (was.current === null) {
      // pertama kali dimuat tepat di Dark Hour: langsung hijau, tanpa animasi panjang
      setShow(on);
    } else if (!was.current && on) {
      if (prefersReduced()) setShow(true);
      else setTrans("in");
    } else if (was.current && !on && !trans) {
      // waktu lewat 00:59 dengan sendirinya: transisi keluar + pesan singkat
      if (prefersReduced()) setShow(false);
      else {
        setTrans("out");
        setTimeout(() => setShow(false), 1750);
        setTimeout(() => setTrans(null), 2700);
      }
      setEnded(true);
      setTimeout(() => setEnded(false), 4200);
    }
    was.current = on;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  useEffect(() => {
    document.documentElement.classList.toggle("darkhour", show);
  }, [show]);
  useDarkMusic(show);

  // selama Dark Hour pengunjung tertahan di Home: pindah halaman & menu cepat dikunci
  useEffect(() => {
    if (!show) return;
    if (path !== "/") router.push("/");
    window.scrollTo({ top: 0, behavior: "smooth" });
    const block = (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || a.target === "_blank") return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin) return;
      if (u.pathname === "/" && (!u.hash || u.hash === "#home")) return;
      e.preventDefault();
      e.stopPropagation();
      playSfx("miss");
      setToast((n) => n + 1);
    };
    document.addEventListener("click", block, true);
    return () => document.removeEventListener("click", block, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const leave = () => {
    if (trans) return;
    const done = () => {
      // waktu kembali normal; kalau jam asli memang sedang tengah malam, majukan ke 01:00
      const real = siteNow(0);
      setOffset(isDarkHour(real) ? 60 - real.mi : 0);
      setShow(false);
      setTrans(null);
    };
    if (prefersReduced()) return done();
    setTrans("out");
    setTimeout(() => setShow(false), 1750);
    setTimeout(done, 2700);
  };

  useEffect(() => {
    if (!show) return;
    const k = (e) => e.key === "Escape" && !document.querySelector(".menu-ov, .clk-ov") && leave();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  return (
    <>
      {show && (
        <>
          {/* lapisan terpisah langsung di body supaya mix-blend-mode menyatu dengan halaman */}
          <i className="dh-tint" aria-hidden="true" />
          <i className="dh-shade" aria-hidden="true" />
          <Spores />
          {toast > 0 && (
            <p key={toast} className="dh-toast" role="alert">
              {x("Waktu berhenti. Kamu tidak bisa pergi ke mana pun selama Dark Hour.", "Time has stopped. You can't go anywhere during the Dark Hour.")}
            </p>
          )}
          <div className="dh-bar" role="status">
            <span className="dh-bar-t">
              <b>DARK HOUR</b> {x("Kamu menemukan jam tersembunyi.", "You found the hidden hour.")}
            </span>
            <button type="button" className="dh-exit" onClick={leave}>
              {x("Kembali ke waktu normal", "Back to normal time")} <kbd>Esc</kbd>
            </button>
          </div>
        </>
      )}
      {ended && !show && (
        <p className="dh-ended" role="status">
          <b>01:00</b> {x("Dark Hour telah berakhir.", "The Dark Hour has ended.")}
        </p>
      )}
      {trans && (
        <Transition
          mode={trans}
          onDone={() => {
            if (trans === "in") {
              setShow(true);
              setTrans(null);
            }
          }}
        />
      )}
    </>
  );
}
