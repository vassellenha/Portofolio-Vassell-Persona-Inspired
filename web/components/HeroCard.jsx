"use client";
// Kartu nama yang digantung dengan lanyard di Home. Geraknya bandul teredam: tarik kartu ke kiri/kanan
// lalu lepas, ia berayun halus sampai diam. Klik/Enter membalik kartu ke sisi belakang ("Hire Me", font Expose).
// Depan = foto formal (/foto.jpg) + nama & peran. Tanpa library; loop berhenti saat kartu diam.
import site from "../data/site.json";
import { useEffect, useRef, useState } from "react";
import { playSfx } from "../lib/sfx";
import { prefersReduced } from "../lib/prefs";
import { useX } from "../lib/useLang";


const EMBERS = [
  ["5%", "34%", 0], ["2%", "66%", 0.9], ["96%", "26%", 0.5], ["98%", "58%", 1.4], ["90%", "97%", 0.2], ["10%", "99%", 1.1], ["48%", "1%", 0.7], ["74%", "99%", 1.7], ["30%", "99%", 0.4], ["60%", "0%", 1.3],
];
// Lapisan bingkai yang terbakar: siluet dirusak filter animasi (nyala berkedip), halo bara, percikan naik
function Burn() {
  return (
    <>
      <span aria-hidden="true" className="hc-halo" />
      <span aria-hidden="true" className="hc-burn" />
      <span aria-hidden="true" className="hc-embers">
        {EMBERS.map(([x, y, d], i) => (
          <i key={i} style={{ left: x, top: y, animationDelay: `${d}s` }} />
        ))}
      </span>
    </>
  );
}

// Aura pemanggilan (biru-cyan) yang menyala di sekeliling kartu belakang (SVG, tiap lidah berkedip sendiri)
const FLAMES = (() => {
  const out = [];
  const top = [28, 46, 64, 82, 100, 118, 136, 154, 172];
  top.forEach((x, i) => out.push({ x, y: 50, r: (i % 3 - 1) * 7, k: 1.5 + ((i * 7) % 5) * 0.28, d: (i * 0.17) % 0.9 }));
  [96, 138, 180, 222, 262].forEach((y, i) => {
    out.push({ x: 26, y, r: -62 + (i % 2) * 14, k: 1.1 + ((i * 3) % 4) * 0.25, d: 0.1 + i * 0.21 });
    out.push({ x: 174, y, r: 62 - (i % 2) * 14, k: 1.1 + ((i * 5) % 4) * 0.25, d: 0.3 + i * 0.19 });
  });
  [44, 100, 156].forEach((x, i) => out.push({ x, y: 284, r: 180 + (i - 1) * 16, k: 0.9, d: 0.2 * i }));
  return out;
})();

function Flames() {
  return (
    <svg className="hc-flames" viewBox="0 0 200 310" aria-hidden="true">
      <defs>
        <linearGradient id="hcf-g" x1="0" y1="1" x2="0" y2="0" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="#0a3fd0" />
          <stop offset=".45" stopColor="#3fb4ff" />
          <stop offset=".85" stopColor="#eaffff" />
        </linearGradient>
        <path id="hcf-p" d="M-11 0 C-15 -12 -6 -22 -7 -34 C-3 -28 -1 -24 0 -18 C1 -30 6 -38 3 -52 C12 -40 17 -26 12 -12 C13 -6 11 -2 8 0 Z" />
      </defs>
      {FLAMES.map((f, i) => (
        <g key={i} transform={`translate(${f.x} ${f.y}) rotate(${f.r}) scale(${(f.k * 0.34).toFixed(3)})`}>
          <use href="#hcf-p" fill="url(#hcf-g)" className="hc-fl" style={{ animationDelay: `-${f.d}s`, animationDuration: `${0.55 + (i % 4) * 0.13}s` }} />
        </g>
      ))}
    </svg>
  );
}

export default function HeroCard({ name, role }) {
  const tx = useX(); // teks dwibahasa (petunjuk, alt, aria-label)
  const stage = useRef(null);
  const holder = useRef(null);
  const card = useRef(null);
  const strap = useRef(null);
  const strapEdge = useRef(null);
  const strapRim = useRef(null);
  const shine = useRef(null);
  const photo = useRef(null);
  const ctl = useRef({});
  const [noPhoto, setNoPhoto] = useState(false);
  const [flame, setFlame] = useState(false);
  // Api ungu = filter SVG beranimasi (turbulence), paling berat di halaman. Hanya jalan saat kartu terlihat
  // dan tab aktif; di luar itu animasinya dicopot supaya browser tidak terus menggambar ulang.
  useEffect(() => {
    if (prefersReduced()) return;
    const el = stage.current;
    let seen = true;
    const upd = () => setFlame(seen && !document.hidden);
    const io = el && "IntersectionObserver" in window ? new IntersectionObserver(([e]) => ((seen = e.isIntersecting), upd()), { rootMargin: "100px" }) : null;
    io?.observe(el);
    document.addEventListener("visibilitychange", upd);
    upd();
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", upd);
    };
  }, []);

  // Gambar bisa gagal dimuat sebelum React terpasang, jadi cek ulang setelah mount.
  useEffect(() => {
    const i = photo.current;
    if (i && i.complete && !i.naturalWidth) setNoPhoto(true);
  }, []);

  useEffect(() => {
    const host = stage.current;
    const el = card.current;
    const reduce = prefersReduced();
    const ay = -14;
    let ax = 0;
    let L = 120; // panjang tali
    let reach = 300; // jarak pengait -> tengah kartu (untuk memetakan gerak pointer ke sudut)
    let th = reduce ? 0 : -0.55; // sudut ayun (rad), 0 = lurus ke bawah
    let om = 0; // kecepatan sudut
    let ry = 0; // putaran balik kartu (derajat)
    let vy = 0;
    let face = 0; // target: kelipatan 180
    let hover = 0;
    let drag = null;
    let moved = 0;
    let raf = 0;
    let last = 0;

    function layout() {
      const r = host.getBoundingClientRect();
      ax = r.width / 2;
      L = Math.max(70, Math.min(r.height - el.offsetHeight - 64, r.height * 0.3));
      reach = L + el.offsetHeight * 0.5;
    }
    function render() {
      if (!holder.current) return; // komponen sudah dilepas (pindah halaman)
      const x = ax + Math.sin(th) * L;
      const y = ay + Math.cos(th) * L;
      // kartu sedikit tertinggal dari tali supaya ayunannya terasa berat
      const lag = Math.max(-0.25, Math.min(0.25, om * 0.05));
      holder.current.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${(-th + lag).toFixed(4)}rad)`;
      el.style.transform = `rotateY(${ry.toFixed(2)}deg)`;
      if (shine.current) shine.current.style.backgroundPosition = `${50 + ry * 1.2 + th * 90}% 50%`;
      const bow = Math.max(-26, Math.min(26, -om * 7));
      const cx = (ax + x) / 2 + Math.cos(th) * bow;
      const cy = (ay + y) / 2 - Math.sin(th) * bow;
      const d = `M${ax.toFixed(1)} ${ay} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      strap.current.setAttribute("d", d);
      strapEdge.current.setAttribute("d", d);
      strapRim.current.setAttribute("d", d);
    }
    function step(now) {
      raf = 0;
      let dt = last ? (now - last) / 1000 : 1 / 60;
      last = now;
      dt = Math.min(dt, 0.05);
      const n = Math.max(1, Math.ceil(dt / 0.008));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        if (drag) {
          // mengikuti pointer dengan halus; kecepatan disimpan supaya ayunan berlanjut saat dilepas
          const k = 1 - Math.exp(-22 * h);
          const nt = th + (drag.target - th) * k;
          om = om * 0.8 + ((nt - th) / h) * 0.2;
          th = nt;
        } else {
          om += -46 * Math.sin(th) * h; // bandul
          om *= Math.exp(-1.25 * h); // redaman udara
          th += om * h;
        }
        const goal = face + hover * 8;
        vy += (goal - ry) * 150 * h; // pegas balik kartu (nyaris teredam kritis)
        vy *= Math.exp(-17 * h);
        ry += vy * h;
      }
      render();
      const still = !drag && Math.abs(om) < 0.004 && Math.abs(th) < 0.003 && Math.abs(vy) < 0.4 && Math.abs(face + hover * 8 - ry) < 0.08;
      if (!still) raf = requestAnimationFrame(step);
      else last = 0;
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const flip = () => {
      face += 180;
      playSfx("flip");
      kick();
    };
    ctl.current = {
      flip,
      nudge: (dir) => {
        om += dir * 2.4;
        kick();
      },
    };

    const down = (e) => {
      drag = { x0: e.clientX, th0: th, target: th };
      moved = 0;
      el.setPointerCapture?.(e.pointerId);
      kick();
    };
    const move = (e) => {
      if (drag) {
        const dx = e.clientX - drag.x0;
        moved = Math.max(moved, Math.abs(dx));
        drag.target = Math.max(-1.15, Math.min(1.15, drag.th0 + dx / reach));
      } else if (e.pointerType === "mouse") {
        const r = el.getBoundingClientRect();
        hover = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      }
      kick();
    };
    const up = () => {
      if (!drag) return;
      drag = null;
      if (moved < 6) flip();
      kick();
    };
    const leave = () => {
      hover = 0;
      kick();
    };
    const ro = new ResizeObserver(() => {
      layout();
      render();
    });
    layout();
    render();
    kick();
    ro.observe(host);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", leave);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  const onKey = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      ctl.current.flip?.();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      ctl.current.nudge?.(e.key === "ArrowRight" ? 1 : -1);
    }
  };

  return (
    <div ref={stage} className="lanyard-stage">
      <svg width="0" height="0" aria-hidden="true" focusable="false" className="absolute">
        <defs>
          <filter id="hc-aura" x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.05 0.17" numOctaves="2" seed="5" result="n">
              {flame && <animate attributeName="seed" values="5;12;3;18;8;15;1;10" dur="0.8s" calcMode="discrete" repeatCount="indefinite" />}
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="n" scale="34" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="hc-burn" x="-8%" y="-8%" width="116%" height="116%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed="3" result="n">
              {flame && <animate attributeName="seed" values="3;8;14;5;19;11;2;16" dur="1.1s" calcMode="discrete" repeatCount="indefinite" />}
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="n" scale="20" xChannelSelector="R" yChannelSelector="G">
              {flame && <animate attributeName="scale" values="16;24;18;26;16" dur="2.2s" repeatCount="indefinite" />}
            </feDisplacementMap>
          </filter>
        </defs>
      </svg>
      <svg className="lanyard-svg" aria-hidden="true">
        {/* tali tenun gaya merchandise P3R (desain sendiri): pita biru bergradasi, jahitan putih di kedua tepi,
            tulisan putih miring berulang dengan ikon bulan */}
        <defs>
          <linearGradient id="hc-strap-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0a2a8f" />
            <stop offset=".55" stopColor="#1766ff" />
            <stop offset="1" stopColor="#2fb8ff" />
          </linearGradient>
        </defs>
        <path ref={strapEdge} fill="none" stroke="#020a24" strokeWidth="23" strokeLinecap="butt" strokeLinejoin="round" />
        <path ref={strapRim} fill="none" stroke="#eaf6ff" strokeOpacity=".85" strokeWidth="19" strokeDasharray="4 3" strokeLinecap="butt" strokeLinejoin="round" />
        <path ref={strap} id="hc-strap" fill="none" stroke="url(#hc-strap-g)" strokeWidth="15" strokeLinecap="butt" strokeLinejoin="round" />
        <text className="lanyard-txt" dy="3.3">
          <textPath href="#hc-strap" startOffset="8">
            {"VASSELL ENHA ATTHAYYA ☾ FULLSTACK DEVELOPER ☾ ".repeat(5)}
          </textPath>
        </text>
      </svg>
      <div ref={holder} className="lanyard-holder">
        <span className="lanyard-clip" aria-hidden="true">
          {/* pengait lobster perak + cincin belah (gambar sendiri) */}
          <svg viewBox="0 0 40 64" width="40" height="64">
            <defs>
              <linearGradient id="hc-metal" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#7d8eab" />
                <stop offset=".35" stopColor="#f4f8ff" />
                <stop offset=".6" stopColor="#aebcd4" />
                <stop offset="1" stopColor="#5f7296" />
              </linearGradient>
            </defs>
            <g stroke="#020a24" strokeWidth="1.6" strokeLinejoin="round">
              <rect x="13" y="0" width="14" height="9" rx="2" fill="url(#hc-metal)" />
              <circle cx="20" cy="13" r="4" fill="url(#hc-metal)" />
              <path d="M12 18c0-3 3-5 8-5s8 2 8 5v14c0 6-3 10-8 10s-8-4-8-10z" fill="url(#hc-metal)" />
              <path d="M24 20v14" stroke="#4d5f82" strokeWidth="2" fill="none" />
              <circle cx="20" cy="52" r="9" fill="none" stroke="url(#hc-metal)" strokeWidth="3.4" />
              <circle cx="20" cy="52" r="9" fill="none" strokeWidth="1" />
            </g>
          </svg>
        </span>
        <div
          ref={card}
          className="hero-card"
          role="button"
          tabIndex={0}
          aria-label={tx(`Kartu nama ${name}, ${role}. Tarik untuk mengayun, tekan Enter untuk membalik.`, `${name}'s ID card, ${role}. Drag to swing, press Enter to flip.`)}
          onKeyDown={onKey}
        >
          {/* DEPAN: kartu nama bergaya Persona 3 (gambar jadi) */}
          <div className="hc-face hc-front">
            <span className="hc-aura" aria-hidden="true" />
            {/* kartu jadi: foto + langit Dark Hour + nama sudah menyatu di gambar */}
            {noPhoto ? (
              <img ref={photo} className="hc-art" src="/foto-blue.jpg" alt={tx(`Foto ${name}, ${role}`, `Photo of ${name}, ${role}`)} draggable={false} />
            ) : (
              <img ref={photo} className="hc-art" src="/card-front.webp" alt={tx(`Kartu nama ${name}, ${role}`, `${name}'s ID card, ${role}`)} draggable={false} onError={() => setNoPhoto(true)} />
            )}
          </div>
          {/* BELAKANG: Memento mori, kobaran api biru */}
          <div className="hc-face hc-back" aria-hidden="true">
            <span className="hc-aura" aria-hidden="true" />
            <Flames />
            <Burn />
            {/* kartu tarot orisinal: bingkai perak berukir, kaca patri kotak-kotak, lambang bulan sabit memeluk jam XII */}
            <div className="hc-win is-dark hc-tarot">
              {site.openToWork !== false && <span className="hc-num">Open to work</span>}
              <div className="hc-sun">
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <defs>
                    <radialGradient id="hct-g" cx="45%" cy="40%" r="65%">
                      <stop offset="0" stopColor="#ffffff" />
                      <stop offset="1" stopColor="#b9d6ff" />
                    </radialGradient>
                  </defs>
                  <circle cx="60" cy="60" r="54" fill="none" stroke="#eaf2ff" strokeWidth="1.5" strokeDasharray="2 4" />
                  {Array.from({ length: 12 }, (_, i) => (
                    <path key={i} d="M60 4l3 8h-6z" fill="#eaf2ff" transform={`rotate(${i * 30} 60 60)`} />
                  ))}
                  {/* bulan sabit */}
                  <path d="M78 20a42 42 0 1 0 0 80a34 34 0 1 1 0-80z" fill="url(#hct-g)" stroke="#0a1a4a" strokeWidth="2.5" />
                  {/* muka jam di dalam lengkung bulan */}
                  <circle cx="66" cy="60" r="20" fill="#0a1a4a" stroke="#eaf2ff" strokeWidth="2.5" />
                  {Array.from({ length: 12 }, (_, i) => (
                    <path key={i} d="M66 43v3.5" stroke="#eaf2ff" strokeWidth={i % 3 ? 1.2 : 2.4} transform={`rotate(${i * 30} 66 60)`} />
                  ))}
                  <path d="M66 60V46M66 60l7 4" stroke="#5fe3ff" strokeWidth="2.6" strokeLinecap="round" />
                  <circle cx="66" cy="60" r="2.4" fill="#5fe3ff" />
                  <path d="M28 26l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5zM98 92l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#eaf2ff" />
                </svg>
              </div>
              <p className="hc-take">
                <span>Hire</span> <span>Me</span>
              </p>
              <span className="hc-arc-name">THE DEVELOPER</span>
            </div>
            <span className="hc-tab" aria-hidden="true">0</span>
            <span className="hc-mori" aria-hidden="true">Memento mori</span>
          </div>
          <div ref={shine} className="hc-shine" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
