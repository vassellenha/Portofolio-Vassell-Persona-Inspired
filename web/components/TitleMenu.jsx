"use client";

// Menu pembuka gaya Persona 3 Reload: karakter terbalik di dalam air, daftar menu italic bertumpuk zigzag,
// pilihan aktif ditandai bilah merah. Isinya jalan pintas ke tiap section halaman.
// Lagu menu: public/music/title-screen.mp3 (berulang). Saat salah satu menu dipilih, lagu menu memudar,
// opening dimainkan dengan lagu biasa, lalu halaman langsung dibuka di section yang dipilih.
import { useEffect, useRef, useState } from "react";
import { playSfx } from "../lib/sfx";
import { sharedAudio } from "../lib/bgm";
import ElapsedClock from "./ElapsedClock";

// Animasi latar (dibuat Vassell, 1280x720 @30fps): masuk 1 detik (cipratan air) diputar sekali,
// lalu idle 4 detik berulang (kantor di balik air, rambut & dasi melayang). Frame terakhir "masuk" = frame
// pertama idle, jadi pergantiannya mulus. Kepala digambar ulang di atas nama lewat topeng tetap
// (menu-head-matte.png) supaya nama VASSELL terselip di belakang kepala seperti MAKOTO di P3R.
const V_IN = "/opening/menu-entrance.mp4";
const V_IDLE = "/opening/menu-idle.mp4";
const POSTER = "/opening/menu-idle-poster.webp";
const MATTE = "/opening/menu-head-matte.png";

// "#opening" = putar animasi opening; "#home" (Resume) = langsung ke beranda tanpa opening.
const OPENING = ["#opening", "Opening", "Putar animasi opening"];
const SECT = [
  ["#home", "Resume", "Lanjut ke beranda"],
  ["#profile", "Profil", "Kenalan dengan Vassell"],
  ["#skills", "Skills", "Kemampuan & tools"],
  ["#projects", "Proyek", "Mission logs & karya"],
  ["#references", "Referensi", "Kata mereka"],
  ["#playground", "Playground", "Mini game"],
  ["#contact", "Kontak", "Hubungi Vassell"],
];
// menu pembuka: Opening paling atas; menu yang dibuka lagi (M): Opening paling bawah
const ITEMS_INTRO = [OPENING, ...SECT];
const QUIT = ["#title", "Quit to Title", "Kembali ke layar judul"];
const ITEMS_REOPEN = [...SECT, OPENING, QUIT];
// tiap baris: geser horizontal (zigzag), putaran & skala sedikit beda, seperti menu P3R
// nilai diambil dari menu jeda P3R: tepi kiri tiap baris berundak, ukuran tidak seragam, cyan beda-beda terang
const ZIG = [0.55, 0.1, 1.0, 0.3, 1.25, 0.45, 0.9, 0.2, 0.7];
const ROT = [-1.5, 1, -0.5, 1.5, -1, 0.5, -1.5, 1, -0.5];
const SCL = [0.92, 1.05, 0.96, 1.12, 1, 0.94, 1.06, 0.98, 0.9];
const TONE = ["#c4f9ff", "#7fe6fa", "#dcfcff", "#62dcf3", "#aef4ff", "#8aeafb", "#cbfaff", "#78e4f8", "#b6f6ff"];

const SONG = "/music/title-screen.mp3";

// reopen: dibuka lagi dari tombol Menu di beranda (tanpa lagu sendiri, musik Jukebox dibiarkan).
export default function TitleMenu({ onChoose, onSkip, reopen = false }) {
  const ITEMS = reopen ? ITEMS_REOPEN : ITEMS_INTRO;
  const [on, setOn] = useState(false);
  const [act, setAct] = useState(0);
  const [going, setGoing] = useState(-1);
  const [needTap, setNeedTap] = useState(false);
  const btns = useRef([]);
  const hov = useRef(-1); // item di bawah kursor/jari (dihitung dari jarak ke huruf, bukan kotak tombol)
  const song = useRef(null);
  const fadeRaf = useRef(0);
  const vIn = useRef(null);
  const vIdle = useRef(null);
  const headCv = useRef(null);
  const [phase, setPhase] = useState("wait"); // wait -> in (cipratan) -> idle

  // hanya tampil kalau intro memang berjalan (kunjungan pertama di tab ini)
  useEffect(() => {
    if (!reopen && !document.documentElement.classList.contains("intro")) return;
    setOn(true);
  }, [reopen]);

  // lagu menu: coba langsung; kalau browser menolak, menyusul di klik / tombol pertama
  useEffect(() => {
    if (!on || reopen) return;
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
      if (stopped || a._handed) return;
      stopped = true;
      off();
      fadeTo(0, 450);
    };
    a._stop = stop;
    // Pilih section (bukan "Mulai"): lagu menu tidak berhenti, tapi dipindah ke elemen audio bersama
    // supaya Jukebox meneruskannya di halaman (lagu yang sama, posisi yang sama).
    a._handoff = () => {
      if (stopped || a.paused || !a.volume) return stop();
      a._handed = true;
      off();
      cancelAnimationFrame(fadeRaf.current);
      const s = sharedAudio();
      if (!s) return;
      s.pause();
      s.loop = false;
      s.muted = false;
      s.volume = a.volume;
      s.src = SONG;
      const pos = a.currentTime;
      const go = () => {
        try {
          s.currentTime = Math.min(pos + 0.25, (s.duration || pos + 1) - 0.5);
        } catch {}
        s.play()
          .then(() => {
            stopped = true;
            a.pause();
          })
          .catch(() => {
            stopped = true;
            a.pause();
          });
      };
      if (s.readyState >= 1) go();
      else s.addEventListener("loadedmetadata", go, { once: true });
      s.load();
      setTimeout(() => !stopped && ((stopped = true), a.pause()), 2500); // jaring pengaman
    };
    window.addEventListener("p3:intro-end", stop);
    return () => {
      window.removeEventListener("p3:intro-end", stop);
      if (!a._handed) stop();
    };
  }, [on]);

  // video masuk -> idle, plus lapisan kepala di atas nama
  useEffect(() => {
    if (!on) return;
    const a = vIn.current;
    const b = vIdle.current;
    const cv = headCv.current;
    if (!a || !b || !cv) return;
    let dead = false;
    let raf = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let idle = false;
    const toIdle = () => {
      if (dead || idle) return;
      idle = true;
      b.play().catch(() => {});
      setPhase("idle");
    };
    let endTimer = 0;
    if (reduce) {
      toIdle();
    } else {
      b.pause();
      a.addEventListener("ended", toIdle, { once: true });
      a.addEventListener(
        "playing",
        () => {
          if (dead || idle) return;
          setPhase("in");
          // cadangan bila event "ended" tidak datang (mis. video dari cache di beberapa browser)
          const left = (a.duration || 1) - a.currentTime;
          endTimer = setTimeout(toIdle, Math.max(0, left / (a.playbackRate || 1)) * 1000 + 250);
        },
        { once: true }
      );
      a.play().catch(toIdle);
    }
    // cadangan: video masuk tidak termuat / tersendat -> idle paling lambat 3 detik
    const late = setTimeout(toIdle, 3000);

    // kepala: salin piksel video idle yang sedang tampil, lalu potong dengan topeng kepala
    const ctx = cv.getContext("2d");
    const matte = new Image();
    let mask = null;
    matte.onload = () => {
      // topeng hitam-putih -> kanvas alfa
      const m = document.createElement("canvas");
      m.width = matte.width;
      m.height = matte.height;
      const mc = m.getContext("2d");
      mc.drawImage(matte, 0, 0);
      const d = mc.getImageData(0, 0, m.width, m.height);
      for (let i = 0; i < d.data.length; i += 4) {
        d.data[i + 3] = d.data[i];
        d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
      }
      mc.putImageData(d, 0, 0);
      mask = m;
    };
    matte.src = MATTE;
    let last = -1;
    const draw = () => {
      if (dead) return;
      if (mask && b.readyState >= 2 && b.currentTime !== last) {
        last = b.currentTime;
        if (cv.width !== mask.width) {
          cv.width = mask.width;
          cv.height = mask.height;
        }
        ctx.globalCompositeOperation = "copy";
        ctx.drawImage(b, 0, 0, cv.width, cv.height);
        ctx.globalCompositeOperation = "destination-in";
        ctx.drawImage(mask, 0, 0);
        ctx.globalCompositeOperation = "source-over";
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      dead = true;
      clearTimeout(late);
      clearTimeout(endTimer);
      cancelAnimationFrame(raf);
      a.pause();
      b.pause();
    };
  }, [on]);

  // fokus awal di menu pertama supaya tombol panah & Enter langsung jalan
  // (menu masih tersembunyi saat fase "wait", jadi fokus dipasang begitu menu terlihat)
  useEffect(() => {
    if (on && phase !== "wait" && !document.activeElement?.closest?.(".tm-menu")) btns.current[act]?.focus({ preventScroll: true });
  }, [on, phase]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const href = ITEMS[i][0];
    if (href === "#opening" || reopen) song.current?._stop?.();
    else song.current?._handoff?.();
    // kilat pilihan sebentar, lalu opening mulai di bawah menu (menu memudar di atasnya)
    const r = btns.current[i]?.getBoundingClientRect();
    const pt = r ? { x: r.left + r.width * 0.3, y: r.top + r.height / 2 } : undefined;
    setTimeout(() => onChoose(href, pt), 140);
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
    <div className={`tm is-${phase}${going >= 0 ? " is-going" : ""}${going >= 0 && ITEMS[going][0] === "#opening" && !reopen ? " is-fade" : ""}`} onKeyDown={onKey}>
      {/* panggung 16:9: air, lalu nama besar, lalu kepala (potongan) di depannya, seperti nama di menu P3R */}
      <div className="tm-bg" aria-hidden="true">
        <div className="tm-stage">
          <video ref={vIdle} className="tm-v" src={V_IDLE} poster={POSTER} muted loop playsInline preload="auto" />
          <p className="tm-name">
            VASSELL<span>ENHA</span>
          </p>
          <canvas ref={headCv} className="tm-head" />
          <video ref={vIn} className={`tm-v tm-v-in${phase === "idle" ? " is-done" : ""}`} src={V_IN} muted playsInline preload="auto" />
        </div>
      </div>
      <div className="tm-tint" aria-hidden="true" />
      <div className="tm-bubbles" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37 + 11) % 100}%`, animationDelay: `${-(i * 1.3) % 9}s`, animationDuration: `${7 + (i % 5) * 1.6}s`, width: `${6 + (i % 4) * 5}px`, height: `${6 + (i % 4) * 5}px` }} />
        ))}
      </div>

      <ElapsedClock className="tm-hud" />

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
          <kbd>Enter</kbd> Pilih <kbd>Esc</kbd> {reopen ? "Tutup" : "Lewati"}
        </span>
      </div>
      {needTap && (
        <p className="tm-tap" aria-hidden="true">
          &#9834; klik di mana saja untuk musik
        </p>
      )}
      <button type="button" className="tm-skip" onClick={onSkip}>
        {reopen ? "Tutup" : "Lewati"}
      </button>
    </div>
  );
}
