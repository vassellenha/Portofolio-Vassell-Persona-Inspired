"use client";
// Layar judul + start menu bergaya P3R New Game+ (Environment A & B).
// Latar = animasi kelas buatan Vassell, dipecah jadi 4 klip (public/title/):
//   title-idle.mp4     jendela + bulan + tirai, berulang tanpa batas (loop disambung crossfade 1 detik)
//   title-to-menu.mp4  kamera mengayun dari jendela ke dalam kelas, diputar sekali
//   classroom-idle.mp4 kelas, berulang tanpa batas (frame akhir = frame awal di sumbernya)
//   menu-to-title.mp4  kamera mengayun balik ke jendela; frame terakhirnya tepat sebelum frame awal title-idle
// Mesin keadaan: title -> toMenu -> menu -> toTitle -> title, dan menu -> leaving (pilih item).
// Teks, menu, dan logo = lapisan HTML terpisah (tidak dipanggang ke video).
import { useCallback, useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import { playSfx } from "../lib/sfx";
import { startTitleSong } from "../lib/titleSong";

const ITEMS = [
  ["#home", "Enter Portfolio"],
  ["#opening", "Play Opening"],
  ["#projects", "Projects"],
  ["#cv", "Download CV"], // unduh /cv.pdf, tetap di start menu
  ["#contact", "Contact"],
];
const CV = "/cv.pdf";
const SRC = {
  ti: "/title/title-idle.mp4",
  tm: "/title/title-to-menu.mp4",
  ci: "/title/classroom-idle.mp4",
  mt: "/title/menu-to-title.mp4",
};
const POSTER = { ti: "/title/title-poster.webp", ci: "/title/classroom-poster.webp" };
// detik di dalam klip transisi saat UI berikutnya mulai muncul (kamera sudah hampir berhenti)
const MENU_AT = 0.5; // title-to-menu: ayunan selesai di frame 21 dari 32
const TITLE_AT = 0.66; // menu-to-title: ayunan selesai di frame 21 dari 161
const BLEND = 40; // ms: klip transisi menimpa loop hampir seketika (ayunan cepat menyamarkan beda posisi tirai; crossfade panjang malah berbayang)

// M tidak dihitung "any button": M membuka menu cepat bawah air (GlobalFx), juga di layar ini
const IGNORE = new Set(["Tab", "Shift", "Control", "Alt", "Meta", "CapsLock", "Escape", "F5", "F12", "m", "M"]);

// start="menu": langsung di start menu kelas (dipakai "Quit to Title" dari menu cepat)
export default function TitleScreen({ onChoose, start = "title" }) {
  const [phase, setPhase] = useState(start); // title | toMenu | menu | toTitle | leaving
  const [act, setAct] = useState(0);
  const [picked, setPicked] = useState(-1);
  const [fade, setFade] = useState(false); // Play Opening: start menu memudar di atas opening
  const [needTap, setNeedTap] = useState(false);
  const phaseRef = useRef(start);
  const v = { ti: useRef(null), tm: useRef(null), ci: useRef(null), mt: useRef(null) };
  const btns = useRef([]);
  const song = useRef(null);
  const reduce = useRef(false);

  const set = useCallback((p) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  // lapisan video yang tampil (DOM langsung, bukan state React: tidak memicu render ulang tiap pergantian)
  const show = useCallback((key, fade = 0) => {
    for (const k of Object.keys(SRC)) {
      const el = v[k].current;
      if (!el) continue;
      if (k === key) {
        el.style.transition = fade ? `opacity ${fade}ms linear` : "none";
        el.style.zIndex = "2";
        el.style.opacity = "1";
      } else {
        el.style.zIndex = "1";
        if (!fade) el.style.opacity = "0";
      }
    }
    if (fade)
      setTimeout(() => {
        for (const k of Object.keys(SRC)) if (k !== key && v[k].current) v[k].current.style.opacity = "0";
      }, fade + 20);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const prime = (el) => {
    if (!el) return;
    try {
      el.pause();
      el.currentTime = 0;
    } catch {}
  };
  const ready = (el, ms = 1200) =>
    new Promise((res) => {
      if (!el || el.readyState >= 3) return res();
      const t = setTimeout(res, ms);
      el.addEventListener("canplay", () => (clearTimeout(t), res()), { once: true });
    });
  // panggil cb saat klip mencapai detik `at` (berbasis frame yang tampil, bukan setTimeout)
  const when = (el, at, cb) => {
    let done = false;
    const fire = () => !done && ((done = true), cb());
    if (el.requestVideoFrameCallback) {
      const tick = (_, m) => (m.mediaTime >= at ? fire() : el.requestVideoFrameCallback(tick));
      el.requestVideoFrameCallback(tick);
    } else {
      const tu = () => el.currentTime >= at && (el.removeEventListener("timeupdate", tu), fire());
      el.addEventListener("timeupdate", tu);
    }
    el.addEventListener("ended", fire, { once: true });
  };

  // pasang sumber video hanya saat layar judul benar-benar tampil
  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.documentElement.classList.contains("intro")) return;
    for (const k of Object.keys(SRC)) {
      const el = v[k].current;
      if (!el) continue;
      el.src = SRC[k];
      el.preload = "auto";
      el.load();
    }
    const first = start === "menu" ? "ci" : "ti";
    show(first);
    if (!reduce.current) v[first].current?.play().catch(() => {});
    song.current = startTitleSong({ onNeedTap: setNeedTap });
    const end = () => song.current?.stop();
    window.addEventListener("p3:intro-end", end);
    return () => {
      window.removeEventListener("p3:intro-end", end);
      if (!song.current?.isHanded()) song.current?.stop();
      Object.values(v).forEach((r) => r.current?.pause());
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- title -> menu ----------
  const toMenu = useCallback(async () => {
    if (phaseRef.current !== "title" && phaseRef.current !== "titleIn") return;
    set("toMenu");
    playSfx("open");
    song.current?.tryPlay();
    const { tm, ci, ti } = { tm: v.tm.current, ci: v.ci.current, ti: v.ti.current };
    const finish = () => {
      if (phaseRef.current !== "toMenu" && phaseRef.current !== "menuIn") return;
      show("ci");
      ci?.play().catch(() => {});
      ti?.pause();
      set("menu");
    };
    if (reduce.current || !tm || !ci) {
      prime(ci);
      return finish();
    }
    prime(ci);
    await ready(tm);
    tm.currentTime = 0;
    tm.play()
      .then(() => {
        show("tm", BLEND);
        when(tm, MENU_AT, () => phaseRef.current === "toMenu" && set("menuIn"));
        tm.addEventListener("ended", finish, { once: true });
      })
      .catch(finish);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- menu -> title ----------
  const toTitle = useCallback(async () => {
    const p = phaseRef.current;
    if (p !== "menu" && p !== "menuIn") return;
    set("toTitle");
    playSfx("move");
    const { mt, ti, ci } = { mt: v.mt.current, ti: v.ti.current, ci: v.ci.current };
    const finish = () => {
      if (phaseRef.current !== "toTitle" && phaseRef.current !== "titleIn") return;
      show("ti");
      ti?.play().catch(() => {});
      ci?.pause();
      set("title");
    };
    if (reduce.current || !mt || !ti) {
      prime(ti);
      return finish();
    }
    prime(ti);
    await ready(mt);
    mt.currentTime = 0;
    mt.play()
      .then(() => {
        show("mt", BLEND);
        when(mt, TITLE_AT, () => phaseRef.current === "toTitle" && set("titleIn"));
        mt.addEventListener("ended", finish, { once: true });
      })
      .catch(finish);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- pilih item ----------
  // i = indeks item start menu; hrefIn = tujuan dari menu cepat (M) yang tidak ada di start menu
  const choose = (i, ptIn, any = false, hrefIn = null) => {
    const p = phaseRef.current;
    if ((!any && p !== "menu" && p !== "menuIn") || p === "leaving" || picked >= 0) return;
    const href = hrefIn || ITEMS[i][0];
    if (href === "#cv") {
      setAct(i);
      playSfx("click");
      const a = document.createElement("a");
      a.href = CV;
      a.download = "CV-Vassell-Enha-Atthayya.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    setAct(i);
    setPicked(i);
    set("leaving");
    playSfx("click");
    if (href === "#opening") (song.current?.stop(), setFade(true));
    else song.current?.handoff();
    const r = btns.current[i]?.getBoundingClientRect();
    const pt = ptIn || (r ? { x: r.left + r.width * 0.25, y: r.top + r.height / 2 } : undefined);
    setTimeout(() => onChoose(href, pt), 160);
  };
  const move = (i) => {
    const n = (i + ITEMS.length) % ITEMS.length;
    if (n === act) return;
    setAct(n);
    playSfx("move");
    btns.current[n]?.focus({ preventScroll: true });
  };

  // pilihan dari menu cepat (M) yang dibuka di atas layar ini
  useEffect(() => {
    const onPick = (e) => {
      const href = e.detail?.href;
      if (!href) return;
      const i = ITEMS.findIndex(([h]) => h === href);
      choose(Math.max(0, i), e.detail?.pt, true, href);
    };
    window.addEventListener("p3:intro-pick", onPick);
    return () => window.removeEventListener("p3:intro-pick", onPick);
  });

  // keyboard global selama layar judul aktif (diam saat menu cepat M terbuka di atasnya)
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".menu-ov")) return;
      const p = phaseRef.current;
      if (p === "title" || p === "titleIn") {
        if (IGNORE.has(e.key)) return;
        e.preventDefault();
        toMenu();
      } else if (p === "menu" || p === "menuIn") {
        if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") (e.preventDefault(), move(act + 1));
        else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") (e.preventDefault(), move(act - 1));
        else if (e.key === "Enter" || e.key === " ") (e.preventDefault(), choose(act));
        else if (e.key === "Escape" || e.key === "Backspace") (e.preventDefault(), toTitle());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // fokus ke item aktif saat menu muncul (aksesibilitas keyboard & pembaca layar)
  useEffect(() => {
    if (phase === "menu" || phase === "menuIn") {
      const el = btns.current[act];
      if (el && document.activeElement !== el) el.focus({ preventScroll: true });
    }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const menuOn = phase === "menuIn" || phase === "menu" || phase === "leaving";
  const titleOn = phase === "title" || phase === "titleIn";

  return (
    <div
      className={`ts is-${phase}${menuOn ? " ts-menu-on" : ""}${titleOn ? " ts-title-on" : ""}${fade ? " ts-fade" : ""}`}
      onPointerDown={(e) => {
        if ((phaseRef.current === "title" || phaseRef.current === "titleIn") && e.button === 0) toMenu();
      }}
    >
      <div className="ts-bg" aria-hidden="true">
        <img className="ts-poster" src={POSTER.ti} alt="" draggable={false} loading="lazy" />
        {["ti", "tm", "ci", "mt"].map((k) => (
          <video key={k} ref={v[k]} className="ts-v" muted playsInline preload="none" loop={k === "ti" || k === "ci"} poster={k === "ci" ? POSTER.ci : k === "ti" ? POSTER.ti : undefined} />
        ))}
      </div>

      {/* Environment A: layar judul */}
      <section className="ts-title" aria-hidden={!titleOn}>
        <p className="ts-kicker">Vassell PORTOFOLIO</p>
        <button type="button" className="ts-press" onClick={toMenu} tabIndex={titleOn ? 0 : -1} aria-label="Tekan tombol apa saja untuk membuka menu">
          <span>Press</span>
          <span>Any</span>
          <span>Button</span>
        </button>
        {needTap ? <p className="ts-sound">Sentuh untuk menyalakan suara</p> : null}
      </section>
      <Logo className="ts-logo-a" title="VEA" />
      {/* tombol M: menu cepat bawah air, sama seperti di portofolio */}
      <button
        type="button"
        className="p3-mbtn ts-mbtn"
        aria-label="Buka menu (tombol M)"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => !document.querySelector(".menu-ov") && (playSfx("open"), window.dispatchEvent(new Event("p3:open-menu")))}
      >
        <i className="p3-mbtn-w" aria-hidden="true" />
        <b>M</b>
        <small>Menu</small>
      </button>

      {/* Environment B: start menu di dalam kelas */}
      <nav className="ts-menu" aria-label="Start menu" aria-hidden={!menuOn}>
        <div className="ts-brand">
          <Logo className="ts-logo-b" title="VEA" />
          <span>Vassell PORTOFOLIO</span>
        </div>
        <ul role="menu" style={{ "--act": act }}>
          <i className="ts-bar" aria-hidden="true" />
          {ITEMS.map(([href, label], i) => (
            <li key={href} role="none" style={{ "--i": i }}>
              <button
                ref={(el) => (btns.current[i] = el)}
                type="button"
                role="menuitem"
                tabIndex={menuOn && i === act ? 0 : -1}
                className={`ts-item${i === act ? " on" : ""}${i === picked ? " go" : ""}`}
                onPointerEnter={(e) => e.pointerType === "mouse" && menuOn && picked < 0 && move(i)}
                onFocus={() => setAct(i)}
                onClick={() => choose(i)}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
        <p className="ts-hint">
          <kbd>Enter</kbd> Pilih <kbd>Esc</kbd> Kembali
        </p>
      </nav>
    </div>
  );
}
