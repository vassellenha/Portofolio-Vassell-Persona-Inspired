"use client";
// Mission Logs: lini masa pengalaman dengan lintasan berkelok. Sebuah bulan melaju di lintasan
// mengikuti scroll (bukan jalan aspal: garis cahaya bulan ala layar kalender P3R); tiap kali melewati pos, log terbuka. Progres hanya maju — setelah
// bulan tiba di tujuan (purnama) semua log tetap terlihat. Fase bulan bertambah tiap pos. Refresh halaman = bulan kembali ke bulan baru.
// Tanpa JS / prefers-reduced-motion: semua log langsung terlihat.
import { useEffect, useRef, useState } from "react";
import Slash from "./Slash";
import { IconBriefcase, IconUsers, IconCamera, IconCap, IconStar } from "./Icons";
import { playSfx } from "../lib/sfx";
import { prefersReduced } from "../lib/prefs";
import T, { L, ax } from "./T";

const XP_ICON = { internship: IconBriefcase, competition: IconStar, photo: IconCamera, org: IconUsers, academic: IconCap };
const XP_KIND = ["internship", "competition", "photo", "org", "academic"];

// Bulan Dark Hour (desain sendiri): fase dihitung dari f = bagian yang terang (0 = bulan baru, 1 = purnama),
// sisi terang di kanan (waxing). litPath dipakai juga untuk mengubah fase langsung lewat DOM saat bulan bergerak.
export function litPath(f, c = 50, r = 40) {
  if (f <= 0.002) return "";
  if (f >= 0.998) return `M${c} ${c - r}A${r} ${r} 0 1 1 ${c} ${c + r}A${r} ${r} 0 1 1 ${c} ${c - r}Z`;
  const rx = Math.abs(1 - 2 * f) * r;
  return `M${c} ${c - r}A${r} ${r} 0 0 1 ${c} ${c + r}A${rx.toFixed(2)} ${r} 0 0 ${f > 0.5 ? 1 : 0} ${c} ${c - r}Z`;
}
const CRATERS = [[38, 34, 7], [60, 30, 4.5], [64, 54, 9], [42, 62, 5.5], [54, 72, 4], [30, 50, 3.5], [72, 40, 3]];

// Bulan kecil untuk pos tiap log (seperti ikon fase bulan di kalender P3R)
export const MoonDot = ({ f, size = 26 }) => (
  <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" focusable="false" className="ml-dot">
    <circle cx="50" cy="50" r="40" className="ml-dot-dark" />
    {f > 0.002 && <path d={litPath(f)} className="ml-dot-lit" />}
    <circle cx="50" cy="50" r="40" fill="none" className="ml-dot-rim" />
  </svg>
);

// Bulan besar yang menempuh lintasan: cakram gelap + permukaan terang bertekstur yang dimask oleh fase,
// halo yang makin kuat mendekati purnama, dan cincin jam berangka Romawi yang berputar pelan.
const BigMoon = ({ litRef, f }) => (
  <svg viewBox="-20 -20 140 140" width="92" height="92" aria-hidden="true" focusable="false" className="ml-moon">
    <defs>
      <radialGradient id="mlHalo">
        <stop offset="45%" stopColor="#bfe6ff" stopOpacity=".55" />
        <stop offset="100%" stopColor="#5fb0ff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="mlSurf" cx="38%" cy="34%" r="75%">
        <stop offset="0%" stopColor="#fffdf0" />
        <stop offset="55%" stopColor="#f1ebcf" />
        <stop offset="100%" stopColor="#c9c3a6" />
      </radialGradient>
      <clipPath id="mlPhase">
        <path ref={litRef} d={litPath(f)} />
      </clipPath>
    </defs>
    <circle cx="50" cy="50" r="68" fill="url(#mlHalo)" className="ml-moon-halo" />
    <g className="ml-moon-ring">
      <circle cx="50" cy="50" r="52" fill="none" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M50 -1v6" transform={`rotate(${i * 30} 50 50)`} className={i % 3 ? "" : "is-major"} />
      ))}
    </g>
    <circle cx="50" cy="50" r="40" className="ml-moon-dark" />
    {CRATERS.map(([x, y, r], i) => (
      <circle key={`d${i}`} cx={x} cy={y} r={r} className="ml-moon-crd" />
    ))}
    <g clipPath="url(#mlPhase)">
      <circle cx="50" cy="50" r="40" fill="url(#mlSurf)" />
      {CRATERS.map(([x, y, r], i) => (
        <circle key={`l${i}`} cx={x} cy={y} r={r} className="ml-moon-crl" />
      ))}
    </g>
    <circle cx="50" cy="50" r="40" fill="none" className="ml-moon-rim" />
  </svg>
);

export default function MissionLogs({ items }) {
  const n = items.length;
  const listRef = useRef(null);
  const roadRef = useRef(null);
  const dashRef = useRef(null);
  const doneRef = useRef(null);
  const vanRef = useRef(null);
  const startRef = useRef(null);
  const endRef = useRef(null);
  const litRef = useRef(null);
  const [armed, setArmed] = useState(false);
  const [shown, setShown] = useState(-1); // indeks log terakhir yang sudah terbuka
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    const list = listRef.current;
    const road = roadRef.current;
    if (!list || !road || !road.getTotalLength) return;
    if (prefersReduced()) return; // semua log langsung terlihat
    setArmed(true);

    const G = { total: 0, nodes: [], y0: 0, y1: 0, ready: false };
    let cur = 0; // panjang lintasan yang sudah ditempuh (px)
    let target = 0;
    let opened = -1;
    let done = false;
    let raf = 0;
    let last = 0;
    let visible = false;
    let lastY = NaN; // posisi terakhir yang sudah dihitung (lenAtY mahal: 22x getPointAtLength)

    // panjang lintasan pada ketinggian y (lintasan selalu turun -> cari biner)
    const lenAtY = (y) => {
      let lo = 0;
      let hi = G.total;
      for (let i = 0; i < 22; i++) {
        const mid = (lo + hi) / 2;
        if (road.getPointAtLength(mid).y < y) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    };

    function build() {
      const box = list.getBoundingClientRect();
      const stamps = [...list.querySelectorAll(".wx-date")];
      if (!stamps.length || !box.width) return;
      const pts = stamps.map((el) => {
        const r = el.getBoundingClientRect();
        return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
      });
      const cx = pts[0][0];
      const amp = Math.max(18, Math.min(96, cx - 16, box.width - cx - 16)); // seberapa lebar kelokannya
      const H = list.offsetHeight;
      const S = [cx, Math.max(8, pts[0][1] - 96)];
      const E = [cx, Math.min(H - 30, pts[pts.length - 1][1] + 150)];
      const all = [S, ...pts, E];
      let d = `M${S[0].toFixed(1)} ${S[1].toFixed(1)}`;
      for (let i = 0; i < all.length - 1; i++) {
        const p = all[i];
        const q = all[i + 1];
        const dy = q[1] - p[1];
        const side = i % 2 ? -1 : 1;
        const k = i === 0 || i === all.length - 2 ? 0.55 : 1; // ruas awal & akhir lebih kalem
        d += `C${(p[0] + side * amp * k).toFixed(1)} ${(p[1] + dy * 0.36).toFixed(1)} ${(q[0] + side * amp * k).toFixed(1)} ${(q[1] - dy * 0.36).toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
      }
      const svg = road.ownerSVGElement;
      svg.setAttribute("viewBox", `0 0 ${box.width} ${H}`);
      svg.style.height = `${H}px`;
      [road, dashRef.current, doneRef.current].forEach((p) => p?.setAttribute("d", d));
      const keep = G.total ? cur / G.total : 0;
      G.total = road.getTotalLength();
      G.y0 = S[1];
      G.y1 = E[1];
      G.nodes = pts.map((p) => lenAtY(p[1]));
      G.ready = true;
      cur = keep * G.total;
      target = Math.max(target, cur);
      if (doneRef.current) doneRef.current.style.strokeDasharray = `${G.total} ${G.total}`;
      if (dashRef.current) dashRef.current.style.strokeDasharray = `${G.total} ${G.total}`;
      if (startRef.current) startRef.current.style.transform = `translate(${S[0]}px, ${S[1]}px)`;
      if (endRef.current) endRef.current.style.transform = `translate(${E[0]}px, ${E[1]}px)`;
      place();
    }

    function place() {
      if (!G.ready) return;
      const p = road.getPointAtLength(cur);
      const van = vanRef.current;
      if (van) {
        van.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      }
      if (doneRef.current) doneRef.current.style.strokeDashoffset = `${G.total - cur}`;
      if (dashRef.current) dashRef.current.style.strokeDashoffset = `${G.total - cur}`;
      // fase bulan mengikuti jarak tempuh secara mulus: bulan baru di start -> purnama di tujuan
      const f = Math.max(0, Math.min(1, cur / G.total));
      litRef.current?.setAttribute("d", litPath(f));
      van?.style.setProperty("--f", f.toFixed(3));
    }

    function tick(now) {
      raf = 0;
      if (!G.ready) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      // titik acuan: 58% tinggi layar. Van mengejar titik itu, tapi tidak pernah mundur.
      const box = list.getBoundingClientRect();
      const y = window.innerHeight * 0.58 - box.top;
      if (y > G.y0 && y !== lastY && target < G.total) target = Math.max(target, y >= G.y1 || box.bottom <= window.innerHeight * 0.92 ? G.total : lenAtY(y));
      lastY = y;
      const gap = target - cur;
      const moving = gap > 0.5;
      if (moving) {
        const speed = Math.max(140, Math.min(1500, gap * 2.6)); // px/detik: ngebut kalau tertinggal jauh
        cur = Math.min(target, cur + speed * dt);
        place();
        let k = opened;
        while (k + 1 < G.nodes.length && cur >= G.nodes[k + 1] - 4) k++;
        if (k !== opened) {
          opened = k;
          setShown(k);
          playSfx("flip");
        }
        if (!done && cur >= G.total - 1) {
          done = true;
          setArrived(true);
          playSfx("rankup");
        }
      }
      vanRef.current?.classList.toggle("is-moving", moving);
      // jalan terus hanya selama van bergerak; saat diam, menunggu scroll/resize berikutnya (kick)
      // (sebelumnya terus menghitung lenAtY tiap frame = ~20% CPU walau tidak ada yang bergerak)
      if (visible && moving) raf = requestAnimationFrame(tick);
    }
    const kick = () => {
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        kick();
      },
      { rootMargin: "200px 0px" }
    );
    io.observe(list);
    const ro = new ResizeObserver(() => {
      build();
      kick();
    });
    ro.observe(list);
    // setelah armed, tata letak bisa bergeser satu frame -> bangun ulang
    const t = setTimeout(build, 60);
    window.addEventListener("scroll", kick, { passive: true });
    return () => {
      clearTimeout(t);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", kick);
      cancelAnimationFrame(raf);
    };
  }, [n]);

  const open = armed ? shown + 1 : n;

  return (
    <div className="ml">
      <div className="mb-8 mt-14 flex flex-wrap items-end gap-x-4 gap-y-2">
        <h3>
          <Slash tone="r" className="text-2xl sm:text-3xl">
            <T k="ml.title" />
          </Slash>
        </h3>
        <p className="text-xs font-black uppercase italic tracking-tighter text-mu" aria-live="polite">
          <span className="text-rt">
            {open}/{n}
          </span>{" "}
          <T k="ml.open" />
          {armed && !arrived ? <T k="ml.scroll" /> : null}
        </p>
      </div>

      <ol ref={listRef} className={`wx ${armed ? "is-armed" : ""} ${arrived ? "is-done" : ""}`} {...ax("Mission logs, terbaru di atas", "Mission logs, newest first")}>
        <li className="ml-layer" aria-hidden="true" role="presentation">
          <svg className="ml-road" preserveAspectRatio="none" focusable="false">
            <path ref={roadRef} className="ml-trail" fill="none" />
            <path ref={dashRef} className="ml-glow" fill="none" />
            <path ref={doneRef} className="ml-done" fill="none" />
          </svg>
          <span ref={startRef} className="ml-pin ml-start">
            <MoonDot f={0} size={30} />
            <b>New Moon</b>
          </span>
          <span ref={endRef} className="ml-pin ml-goal">
            <i />
            <b>{arrived ? <T k="ml.done" /> : <T k="ml.goal" />}</b>
          </span>
          <span ref={vanRef} className="ml-van">
            <span className="ml-van-in">
              <BigMoon litRef={litRef} f={armed ? 0 : 1} />
            </span>
          </span>
        </li>

        {items.map((e, i) => {
          const Icon = XP_ICON[e.kind] ?? IconBriefcase;
          const no = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"][i] ?? String(i + 1);
          const on = !armed || i <= shown;
          return (
            <li key={i} className={`wx-row ${i % 2 ? "is-alt" : ""} ${on ? "is-shown" : ""}`}>
              <div className="wx-date" aria-hidden="true">
                <span className="wx-yr">{e.year}</span>
                <span className="wx-moon">
                  <MoonDot f={(i + 1) / n} size={30} />
                </span>
                <span className="wx-no">{no}</span>
              </div>
              <article className="wx-card">
                {i === 0 && <span className="wx-new">
                    <T k="ml.new" />
                  </span>}
                <div className="wx-in inv">
                  <span className="wx-dots" aria-hidden="true" />
                  <span className="wx-ghost" aria-hidden="true">{no}</span>
                  <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="wx-icon">
                      <Icon width={20} height={20} />
                    </span>
                    <span className="-skew-x-12 bg-fg px-2 py-0.5 text-[0.7rem] font-black uppercase italic tracking-tighter text-bg">
                      <span className="inline-block skew-x-12">
                        Log {no} · <T k={`ml.kind.${XP_KIND.includes(e.kind) ? e.kind : "other"}`} />
                      </span>
                    </span>
                    <span className="text-[0.7rem] font-black uppercase italic tracking-tighter text-rt sm:text-xs">
                      <L o={e} k="period" />
                    </span>
                  </div>
                  <h4 className="relative mt-4 font-display text-xl font-black uppercase italic leading-[1.05] tracking-tighter sm:text-2xl">
                    <L o={e} k="role" />
                  </h4>
                  <p className="relative mt-2">
                    <span className="inline-block -skew-x-12 bg-red px-2 py-1 text-xs font-black tracking-tight text-[#ecf3fe] sm:text-sm">
                      <span className="inline-block skew-x-12">
                        <L o={e} k="org" />
                      </span>
                    </span>
                  </p>
                  <p className="relative mt-3 text-sm font-semibold leading-relaxed">
                    <L o={e} k="desc" />
                  </p>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
