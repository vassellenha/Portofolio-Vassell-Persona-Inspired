"use client";
// Home khusus Dark Hour (menggantikan beranda selama 00:00-00:59 jam situs).
// Tata letak asimetris ala P3R: nama dalam blok miring bertumpuk (cut-in), kartu Dark Hour tergantung rantai
// dengan efek miring 3D, menara Tartarus + bulan hijau di belakang, partikel melayang, pita berjalan di bawah.
// Satu-satunya jalan keluar: menyetel jam lagi (HUD jam kanan atas atau tombol "Jam Menara").
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Tartarus from "./Tartarus";
import TartarusMode, { Shadow } from "./TartarusMode";
import { PhaseIcon } from "./DateHud";
import { useX } from "../lib/useLang";
import { playSfx } from "../lib/sfx";
import { prefersReduced } from "../lib/prefs";
import profile from "../data/profile.json";

const ClockModal = dynamic(() => import("./ClockModal"), { ssr: false });
const pad = (n) => String(n).padStart(2, "0");
const WD_ID = ["MIN", "SEN", "SEL", "RAB", "KAM", "JUM", "SAB"];
const WD_EN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

// partikel hijau melayang naik (canvas ringan)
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
    const P = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 2.4, v: 0.0002 + Math.random() * 0.0007, s: Math.random() * 6.28, a: 0.2 + Math.random() * 0.6 }));
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of P) {
        p.y -= p.v;
        p.s += 0.01;
        if (p.y < -0.02) {
          p.y = 1.02;
          p.x = Math.random();
        }
        const px = (p.x + Math.sin(p.s) * 0.012) * w;
        const py = p.y * h;
        const rr = p.r * 4 * (w > 1400 ? 1.4 : 1);
        const g = ctx.createRadialGradient(px, py, 0, px, py, rr);
        g.addColorStop(0, `rgba(200,255,210,${p.a})`);
        g.addColorStop(0.35, `rgba(26,255,102,${p.a * 0.5})`);
        g.addColorStop(1, "rgba(26,255,102,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rr, 0, Math.PI * 2);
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
  return <canvas ref={ref} className="dhx-spores" aria-hidden="true" />;
}

// detik berjalan untuk HUD 00:MM:SS (komponen kecil sendiri supaya halaman tidak dirender ulang tiap detik)
function Secs() {
  const [sec, set] = useState(() => new Date().getSeconds());
  useEffect(() => {
    const id = setInterval(() => set(new Date().getSeconds()), 1000);
    return () => clearInterval(id);
  }, []);
  return <small>:{String(sec).padStart(2, "0")}</small>;
}

// kartu tergantung rantai: miring 3D mengikuti kursor + kilau
function HangCard() {
  const x = useX();
  const card = useRef(null);
  const onMove = (e) => {
    const el = card.current;
    if (!el || prefersReduced()) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-py * 14).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(px * 18).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${((px + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${((py + 0.5) * 100).toFixed(1)}%`);
  };
  const reset = () => {
    const el = card.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };
  return (
    <div className="dhx-hang" onPointerMove={onMove} onPointerLeave={reset}>
      {/* rantai menjulur sampai tepi atas layar (mata rantai bergantian menghadap depan & samping) */}
      <span className="dhx-chain" aria-hidden="true" />
      <div ref={card} className="dhx-card">
        <i className="dhx-clip" aria-hidden="true" />
        <img src="/dh-card.webp" width="654" height="874" alt={x("Kartu Dark Hour: Vassell Enha Atthayya, Fullstack Developer", "Dark Hour card: Vassell Enha Atthayya, Fullstack Developer")} draggable="false" />
        <i className="dhx-glare" aria-hidden="true" />
      </div>
      <span className="dhx-shards" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <i key={i} />
        ))}
      </span>
    </div>
  );
}

export default function DarkHome({ t, entering, onReady }) {
  const x = useX();
  const [clock, setClock] = useState(false);
  const [enter] = useState(entering); // dikunci saat mount supaya jeda animasi masuk tidak berubah di tengah jalan
  const root = useRef(null);

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    onReady?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [tower, setTower] = useState(false);
  const [wipe, setWipe] = useState(0);
  // masuk/keluar Tartarus dengan sapuan diagonal hijau (konten berganti di tengah sapuan)
  const sweep = (fn) => {
    setWipe((n) => n + 1);
    setTimeout(fn, 380);
    setTimeout(() => setWipe(0), 820);
  };
  const enterTower = () => {
    playSfx("open");
    sweep(() => setTower(true));
  };
  const leaveTower = () => {
    playSfx("flip");
    sweep(() => setTower(false));
  };
  const openClock = () => {
    playSfx("open");
    setClock(true);
  };
  const h = t?.h ?? 0;
  const mi = t?.mi ?? 0;
  const ticker = Array.from({ length: 3 }, (_, i) => (
    <span key={i}>
      DARK HOUR <b>{"//"}</b> {x("SISTEM INFORMASI — TELKOM UNIVERSITY", "INFORMATION SYSTEMS — TELKOM UNIVERSITY")} <b>{"//"}</b> {profile.title.toUpperCase()} <b>{"//"}</b> 00:{pad(mi)} <b>{"//"}</b>{" "}
    </span>
  ));

  return (
    <div ref={root} tabIndex={-1} className={`dhx ${enter ? "is-enter" : ""}`} role="region" aria-label="Dark Hour">
      <div className="dhx-bg" aria-hidden="true">
        <Tartarus />
        {/* lantai Tartarus: kotak-kotak dalam perspektif + lingkaran access point + Shadow yang mengintai */}
        <div className="dhx-floor">
          <i className="dhx-checker" />
        </div>
        <svg className="dhx-street" viewBox="0 0 1600 120" preserveAspectRatio="xMidYMax slice">
          <g className="dhx-blood">
            <ellipse cx="300" cy="108" rx="170" ry="9" />
            <ellipse cx="760" cy="114" rx="220" ry="7" />
            <ellipse cx="1340" cy="104" rx="140" ry="8" />
          </g>
          <g className="dhx-coffins">
            {[120, 260, 560, 690, 1180, 1290, 1480].map((cx, j) => {
              const k = j % 3 === 0 ? 1.3 : 1;
              return <path key={cx} d={`M${cx - 7 * k} 112L${cx - 13 * k} ${112 - 42 * k}L${cx - 8 * k} ${112 - 70 * k}H${cx + 8 * k}L${cx + 13 * k} ${112 - 42 * k}L${cx + 7 * k} 112Z`} />;
            })}
          </g>
        </svg>
        <svg className="dhx-ap" viewBox="0 0 400 140">
          <ellipse cx="200" cy="70" rx="190" ry="60" />
          <ellipse cx="200" cy="70" rx="150" ry="46" className="is-in" />
          <ellipse cx="200" cy="70" rx="96" ry="30" className="is-in2" />
          {Array.from({ length: 18 }, (_, i) => {
            const a = (i / 18) * Math.PI * 2;
            return <circle key={i} cx={200 + Math.cos(a) * 170} cy={70 + Math.sin(a) * 53} r="4.5" />;
          })}
        </svg>
        <span className="dhx-lurk is-a"><Shadow c="#1aff66" n="?" seed={11} /></span>
        <span className="dhx-lurk is-b"><Shadow c="#e63946" n="?" seed={17} /></span>
        <i className="dhx-mist" />
        <Spores />
        <i className="dhx-dots" />
        <i className="dhx-scan" />
        <i className="dhx-vig" />
      </div>

      <header className="dhx-top">
        <div className="dhx-tl">
          <p className="dhx-badge">
            <i aria-hidden="true" />
            DARK HOUR
          </p>
          <p className="dhx-fpill" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M10 2h4v4h2v5h-2v11h-4V11H8V6h2z" /></svg>
            Tartarus <b>1F</b>
          </p>
        </div>
        <button type="button" className="dhx-hud" onClick={openClock} aria-label={x(`Jam ${pad(h)}:${pad(mi)}. Setel jam`, `Time ${pad(h)}:${pad(mi)}. Set the clock`)}>
          <span className="dhx-hud-ghost" aria-hidden="true">DARK HOUR</span>
          <span className="dhx-hud-date">
            <b>{t ? x(`${t.d}/${t.mo}`, `${t.mo}/${t.d}`) : "--"}</b>
            <em>{t ? x(WD_ID[t.wd], WD_EN[t.wd]) : ""}</em>
            <small>Dark Hour</small>
          </span>
          <span className="dhx-hud-moon">{t && <PhaseIcon ms={t.ms} size={44} />}</span>
          <span className="dhx-hud-time">
            <b>
              {pad(h)}:{pad(mi)}
              <Secs />
            </b>
            <em>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
              {x("SETEL JAM", "SET CLOCK")}
            </em>
          </span>
        </button>
      </header>

      <main className="dhx-main">
        <section className="dhx-left">
          <p className="dhx-tag">
            <span>{x("PORTOFOLIO // 2026", "PORTFOLIO // 2026")}</span>
            <em>{x("JAM TERSEMBUNYI", "HIDDEN HOUR")}</em>
          </p>
          <h1 className="dhx-name">
            {profile.name.split(" ").map((w, i) => (
              <span key={w} className={`dhx-n dhx-n${i + 1}`} style={{ "--d": `${0.12 + i * 0.12}s` }}>
                <b>{w}</b>
              </span>
            ))}
          </h1>
          <p className="dhx-role">
            <span>{profile.title}</span>
            <em>a.k.a. “{profile.nickname}”</em>
          </p>
          <p className="dhx-line">{x("Membangun web yang rapi dan andal, bahkan saat jam berhenti di tengah malam.", "Building clean, reliable web apps, even when the clock stops at midnight.")}</p>
          <div className="dhx-cta">
            <button type="button" className="dhx-btn is-tower" onClick={enterTower}>
              <span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4v4h2v5h-2v11h-4V11H8V6h2z" /></svg>
                {x("Masuk Tartarus", "Enter Tartarus")}
              </span>
            </button>
            <a className="dhx-btn is-fill" href={profile.cv} target="_blank" rel="noreferrer" onClick={() => playSfx("click")}>
              <span>{x("Lihat CV", "View CV")}</span>
            </a>
            <a className="dhx-btn is-line" href={`mailto:${profile.email}`} onClick={() => playSfx("click")}>
              <span>{x("Kirim Email", "Email Me")}</span>
            </a>
            <button type="button" className="dhx-btn is-glass" onClick={openClock}>
              <span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                {x("Jam Menara", "Tower Clock")}
              </span>
            </button>
          </div>
        </section>
        <section className="dhx-right">
          <HangCard />
        </section>
      </main>

      <div className="dhx-tick" aria-hidden="true">
        <i className="dhx-tick-tag">00:00</i>
        <div className="dhx-tick-win">
          <div className="dhx-tick-run">
            {[0, 1].map((k) => (
              <span key={k}>{ticker}</span>
            ))}
          </div>
        </div>
      </div>

      {tower && <TartarusMode onExit={leaveTower} />}
      {wipe > 0 && <i key={wipe} className="dhx-wipe" aria-hidden="true"><b>TARTARUS</b></i>}
      {clock && <ClockModal onClose={() => setClock(false)} />}
    </div>
  );
}
