"use client";

// Menu cepat gaya Persona 3 Reload (tombol M / tombol Menu): karakter terbalik di dalam air, daftar menu italic
// bertumpuk zigzag, pilihan aktif ditandai bilah merah. Hanya tersedia di dalam portofolio.
// 9 item: Home, Profil, Skills, Proyek, Referensi, Playground, Kontak, Settings, Return to Title.
import { useEffect, useRef, useState } from "react";
import { playSfx } from "../lib/sfx";
import ElapsedClock from "./ElapsedClock";
import SettingsPanel from "./SettingsPanel";
import T from "./T";
import { prefersReduced } from "../lib/prefs";

// Animasi latar (dibuat Vassell, 1280x720 @30fps): masuk 1 detik (cipratan air) diputar sekali,
// lalu idle 4 detik berulang (kantor di balik air, rambut & dasi melayang). Frame terakhir "masuk" = frame
// pertama idle, jadi pergantiannya mulus. Kepala digambar ulang di atas nama lewat topeng tetap
// (menu-head-matte.png) supaya nama VASSELL terselip di belakang kepala seperti MAKOTO di P3R.
const V_IN = "/opening/menu-entrance.mp4";
const V_IDLE = "/opening/menu-idle.mp4";
const POSTER = "/opening/menu-idle-poster.webp";
const MATTE = "/opening/menu-head-matte.png";

// [href, kunci label, kunci deskripsi]; #settings membuka panel Settings, #title = Return to Title
const ITEMS = [
  ["#home", "qm.home", "qm.home.desc"],
  ["#profile", "qm.profile", "qm.profile.desc"],
  ["#skills", "qm.skills", "qm.skills.desc"],
  ["#projects", "qm.projects", "qm.projects.desc"],
  ["#references", "qm.references", "qm.references.desc"],
  ["#playground", "qm.playground", "qm.playground.desc"],
  ["#contact", "qm.contact", "qm.contact.desc"],
  ["#settings", "qm.settings", "qm.settings.desc"],
  ["#title", "qm.title_return", "qm.title_return.desc"],
];
// tiap baris: geser horizontal (zigzag), putaran & skala sedikit beda, seperti menu P3R
// nilai diambil dari menu jeda P3R: tepi kiri tiap baris berundak, ukuran tidak seragam, cyan beda-beda terang
const ZIG = [0.55, 0.1, 1.0, 0.3, 1.25, 0.45, 0.9, 0.2, 0.7];
const ROT = [-1.5, 1, -0.5, 1.5, -1, 0.5, -1.5, 1, -0.5];
const SCL = [0.92, 1.05, 0.96, 1.12, 1, 0.94, 1.06, 0.98, 0.9];
const TONE = ["#c4f9ff", "#7fe6fa", "#dcfcff", "#62dcf3", "#aef4ff", "#8aeafb", "#cbfaff", "#78e4f8", "#b6f6ff"];

export default function TitleMenu({ onChoose, onSkip }) {
  const [on, setOn] = useState(false);
  const [act, setAct] = useState(0);
  const [going, setGoing] = useState(-1);
  const [view, setView] = useState("menu"); // menu | settings
  const btns = useRef([]);
  const hov = useRef(-1); // item di bawah kursor/jari (dihitung dari jarak ke huruf, bukan kotak tombol)
  const vIn = useRef(null);
  const vIdle = useRef(null);
  const headCv = useRef(null);
  const [phase, setPhase] = useState("wait"); // wait -> in (cipratan) -> idle

  useEffect(() => setOn(true), []);

  // Esc: Settings -> kembali ke menu; menu -> tutup tanpa pindah halaman (M ditangani GlobalFx)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" || e.repeat) return;
      e.preventDefault();
      if (view === "settings") backToMenu();
      else onSkip?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

// video masuk -> idle, plus lapisan kepala di atas nama
  useEffect(() => {
    if (!on) return;
    const a = vIn.current;
    const b = vIdle.current;
    const cv = headCv.current;
    if (!a || !b || !cv) return;
    let dead = false;
    let raf = 0;
    const reduce = prefersReduced();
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
  const backToMenu = () => {
    playSfx("move");
    setView("menu");
    setTimeout(() => btns.current[7]?.focus({ preventScroll: true }), 30);
  };
  const choose = (i) => {
    if (going >= 0 || view !== "menu") return;
    setAct(i);
    playSfx("click");
    const href = ITEMS[i][0];
    if (href === "#settings") return setView("settings");
    setGoing(i);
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
    if (going >= 0 || view !== "menu") return;
    if (["ArrowDown", "s", "S"].includes(e.key)) {
      e.preventDefault();
      move(act + 1);
    } else if (["ArrowUp", "w", "W"].includes(e.key)) {
      e.preventDefault();
      move(act - 1);
    }
  };

  return (
    <div className={`tm is-${phase}${going >= 0 ? " is-going" : ""}${view === "settings" ? " is-settings" : ""}`} onKeyDown={onKey}>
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

      <nav className="tm-menu" aria-label="Menu" aria-hidden={view === "settings"} inert={view === "settings" ? "" : undefined} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => (hov.current = -1)}>
        <ul>
          {ITEMS.map(([href, lk], i) => (
            <li key={href} style={{ "--zig": ZIG[i], "--rot": `${ROT[i]}deg`, "--scl": SCL[i], "--c": TONE[i], "--i": i }}>
              <button
                ref={(el) => (btns.current[i] = el)}
                type="button"
                className={`tm-item${act === i ? " on" : ""}${going === i ? " go" : ""}`}
                onFocus={() => setAct(i)}
                onClick={(e) => choose(e.detail > 0 && hov.current >= 0 ? hov.current : i)}
              >
                <i className="tm-w" aria-hidden="true" />
                <span>
                  <T k={lk} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {view === "settings" && <SettingsPanel onBack={backToMenu} />}

      <div className="tm-help" aria-live="polite">
        <b key={act}>
          <T k={ITEMS[act][2]} />
        </b>
        <small>Command</small>
        <span>
          <kbd>Enter</kbd> <T k="key.select" /> <kbd>Esc</kbd> {view === "settings" ? <T k="key.back" /> : <T k="key.close" />} <kbd>M</kbd> <T k="key.menu" />
        </span>
      </div>
      <button
        type="button"
        className="tm-skip"
        onClick={(e) => {
          if (view === "settings") return backToMenu();
          const r = e.currentTarget.getBoundingClientRect();
          onSkip?.(e.detail ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined); // iris dari tombol bila diklik
        }}
      >
        {view === "settings" ? <T k="btn.back" /> : <T k="btn.close" />}
      </button>
    </div>
  );
}
