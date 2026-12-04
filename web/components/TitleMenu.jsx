"use client";

// Menu pembuka gaya Persona 3 Reload: karakter terbalik di dalam air, daftar menu italic bertumpuk zigzag,
// pilihan aktif ditandai bilah merah. Isinya jalan pintas ke tiap section halaman.
// Lagu menu: public/music/title-screen.mp3 (berulang). Saat salah satu menu dipilih, lagu menu memudar,
// opening dimainkan dengan lagu biasa, lalu halaman langsung dibuka di section yang dipilih.
import { useEffect, useRef, useState } from "react";
import { playSfx } from "../lib/sfx";

const ITEMS = [
  ["#home", "Mulai", "Buka beranda"],
  ["#profile", "Profil", "Kenalan dengan Vassell"],
  ["#skills", "Skills", "Kemampuan & tools"],
  ["#projects", "Proyek", "Mission logs & karya"],
  ["#references", "Referensi", "Kata mereka"],
  ["#playground", "Playground", "Mini game"],
  ["#contact", "Kontak", "Hubungi Vassell"],
];
// tiap baris: geser horizontal (zigzag), putaran & skala sedikit beda, seperti menu P3R
// nilai diambil dari menu jeda P3R: tepi kiri tiap baris berundak, ukuran tidak seragam, cyan beda-beda terang
const ZIG = [0.55, 0.1, 1.0, 0.3, 1.25, 0.45, 0.9];
const ROT = [-1.5, 1, -0.5, 1.5, -1, 0.5, -1.5];
const SCL = [0.92, 1.05, 0.96, 1.12, 1, 0.94, 1.06];
const TONE = ["#c4f9ff", "#7fe6fa", "#dcfcff", "#62dcf3", "#aef4ff", "#8aeafb", "#cbfaff"];
// cipratan air saat menu dibuka: gumpalan besar + percikan kecil (posisi %, ukuran vmax, jeda ms), angka tetap supaya SSR sama
const SPLASH = Array.from({ length: 30 }, (_, i) => {
  const big = i < 12;
  return [(i * 37 + 9) % 100, (i * 53 + 17) % 100, big ? 22 + ((i * 7) % 16) : 3 + ((i * 5) % 7), big ? (i * 23) % 120 : 60 + ((i * 31) % 160)];
});
const SONG = "/music/title-screen.mp3";

export default function TitleMenu({ onChoose, onSkip }) {
  const [on, setOn] = useState(false);
  const [act, setAct] = useState(0);
  const [going, setGoing] = useState(-1);
  const [needTap, setNeedTap] = useState(false);
  const btns = useRef([]);
  const hov = useRef(-1); // item di bawah kursor/jari (dihitung dari jarak ke huruf, bukan kotak tombol)
  const song = useRef(null);
  const fadeRaf = useRef(0);

  // hanya tampil kalau intro memang berjalan (kunjungan pertama di tab ini)
  useEffect(() => {
    if (!document.documentElement.classList.contains("intro")) return;
    setOn(true);
  }, []);

  // lagu menu: coba langsung; kalau browser menolak, menyusul di klik / tombol pertama
  useEffect(() => {
    if (!on) return;
    let vol = 0.38;
    try {
      const pf = JSON.parse(localStorage.getItem("p5:jukebox") || "{}");
      if (pf && pf.v === 2 && typeof pf.vol === "number") vol = Math.min(0.6, pf.vol * 1.4);
      if (sessionStorage.getItem("p5:bgm-off") === "1") vol = 0;
    } catch {}
    const a = new Audio(SONG);
    a.loop = true;
    a.preload = "auto";
    a.volume = 0;
    song.current = a;
    let stopped = false;
    const EV = ["pointerdown", "keydown", "touchend"];
    const off = () => EV.forEach((e) => window.removeEventListener(e, tryPlay, true));
    function fadeTo(target, ms) {
      cancelAnimationFrame(fadeRaf.current);
      const v0 = a.volume;
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms);
        a.volume = Math.max(0, Math.min(1, v0 + (target - v0) * k));
        if (k < 1) fadeRaf.current = requestAnimationFrame(step);
        else if (target === 0) a.pause();
      };
      fadeRaf.current = requestAnimationFrame(step);
    }
    function tryPlay() {
      if (stopped || !vol) return;
      a.play()
        .then(() => {
          off();
          setNeedTap(false);
          playSfx("open");
          fadeTo(vol, 1600);
        })
        .catch(() => setNeedTap(true));
    }
    EV.forEach((e) => window.addEventListener(e, tryPlay, true));
    tryPlay();
    const stop = () => {
      if (stopped) return;
      stopped = true;
      off();
      fadeTo(0, 450);
    };
    a._stop = stop;
    window.addEventListener("p3:intro-end", stop);
    return () => {
      window.removeEventListener("p3:intro-end", stop);
      stop();
    };
  }, [on]);

  // fokus awal di menu pertama supaya tombol panah & Enter langsung jalan
  useEffect(() => {
    if (on) btns.current[0]?.focus({ preventScroll: true });
  }, [on]);

  if (!on) return null;

  const move = (i) => {
    const n = (i + ITEMS.length) % ITEMS.length;
    if (n !== act) playSfx("move");
    setAct(n);
    btns.current[n]?.focus({ preventScroll: true });
  };
  const choose = (i) => {
    if (going >= 0) return;
    setAct(i);
    setGoing(i);
    playSfx("click");
    song.current?._stop?.();
    // biarkan kilat pilihan terlihat sebentar sebelum opening dimulai
    setTimeout(() => onChoose(ITEMS[i][0]), 320);
  };
  // Baris menu sengaja saling tumpuk, jadi kotak tombolnya juga tumpang tindih. Supaya yang terpilih
  // selalu kata yang memang ditunjuk, cari baris terdekat dalam arah miring daftar (diputar balik 10 derajat).
  const pick = (e) => {
    if (going >= 0) return;
    const a = (10 * Math.PI) / 180;
    let best = -1;
    let bd = Infinity;
    btns.current.forEach((b, i) => {
      const r = b?.querySelector("span")?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.x + r.width / 2);
      const dy = e.clientY - (r.y + r.height / 2);
      const lx = dx * Math.cos(a) - dy * Math.sin(a); // sepanjang baris (miring naik ke kanan)
      const ly = dx * Math.sin(a) + dy * Math.cos(a); // tegak lurus baris
      if (Math.abs(lx) > r.width * 0.62) return;
      const d = Math.abs(ly);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    hov.current = best;
    if (best >= 0) move(best);
  };
  const onKey = (e) => {
    if (going >= 0) return;
    if (["ArrowDown", "s", "S"].includes(e.key)) {
      e.preventDefault();
      move(act + 1);
    } else if (["ArrowUp", "w", "W"].includes(e.key)) {
      e.preventDefault();
      move(act - 1);
    }
  };

  return (
    <div className={`tm${going >= 0 ? " is-going" : ""}`} onKeyDown={onKey}>
      {/* panggung 16:9: air, lalu nama besar, lalu kepala (potongan) di depannya, seperti nama di menu P3R */}
      <div className="tm-bg" aria-hidden="true">
        <div className="tm-stage">
          <img className="tm-l0" src="/opening/menu-bg.webp" alt="" draggable={false} />
          <p className="tm-name">
            VASSELL<span>ENHA</span>
          </p>
          <img className="tm-l2" src="/opening/menu-fg.webp" alt="" draggable={false} />
        </div>
      </div>
      <div className="tm-tint" aria-hidden="true" />
      <div className="tm-bubbles" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37 + 11) % 100}%`, animationDelay: `${-(i * 1.3) % 9}s`, animationDuration: `${7 + (i % 5) * 1.6}s`, width: `${6 + (i % 4) * 5}px`, height: `${6 + (i % 4) * 5}px` }} />
        ))}
      </div>

      <div className="tm-splash" aria-hidden="true">
        {SPLASH.map(([x, y, r, d], i) => (
          <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: `${r}vmax`, height: `${r}vmax`, animationDelay: `${d}ms` }} />
        ))}
      </div>

      <div className="tm-hud" aria-hidden="true">
        <b>Vassell Enha Atthayya</b>
        <span>full stack developer</span>
      </div>

      <nav className="tm-menu" aria-label="Menu pembuka: pilih section" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => (hov.current = -1)}>
        <ul>
          {ITEMS.map(([href, label], i) => (
            <li key={href} style={{ "--zig": ZIG[i], "--rot": `${ROT[i]}deg`, "--scl": SCL[i], "--c": TONE[i], "--i": i }}>
              <button
                ref={(el) => (btns.current[i] = el)}
                type="button"
                className={`tm-item${act === i ? " on" : ""}${going === i ? " go" : ""}`}
                onFocus={() => setAct(i)}
                onClick={(e) => choose(e.detail > 0 && hov.current >= 0 ? hov.current : i)}
              >
                <i className="tm-w" aria-hidden="true" />
                <span>{label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="tm-help" aria-live="polite">
        <b key={act}>{ITEMS[act][2]}</b>
        <small>Command</small>
        <span>
          <kbd>Enter</kbd> Pilih <kbd>Esc</kbd> Lewati
        </span>
      </div>
      {needTap && (
        <p className="tm-tap" aria-hidden="true">
          &#9834; klik di mana saja untuk musik
        </p>
      )}
      <button type="button" className="tm-skip" onClick={onSkip}>
        Lewati
      </button>
    </div>
  );
}
