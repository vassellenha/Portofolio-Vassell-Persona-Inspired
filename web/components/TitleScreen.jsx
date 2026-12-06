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
import { startTitleSong, titleMusicOff } from "../lib/titleSong";
import T from "./T";
import { setLang, getLang } from "../lib/i18n";
import { useT } from "../lib/useLang";
import { prefersReduced } from "../lib/prefs";

// Label start menu sengaja tetap bahasa Inggris di kedua bahasa; deskripsinya mengikuti bahasa aktif.
const ITEMS = [
  ["#home", "Enter Portfolio", "ts.enter.desc"],
  ["#opening", "Play Opening", "ts.opening.desc"],
];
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

// Tombol yang tidak dihitung "any button" (navigasi fokus, modifier, tombol sistem). M = tombol biasa di sini:
// menu cepat hanya tersedia di dalam portofolio.
const IGNORE = new Set(["Tab", "Shift", "Control", "Alt", "Meta", "CapsLock", "Escape", "F5", "F11", "F12"]);

export default function TitleScreen({ onChoose, start = "title" }) {
  const [phase, setPhase] = useState(start); // title | toMenu | menu | toTitle | leaving
  const [act, setAct] = useState(0);
  const [picked, setPicked] = useState(-1);
  const [fade, setFade] = useState(false); // Play Opening: start menu memudar di atas opening
  const [needTap, setNeedTap] = useState(false);
  const [musicOff, setMusicOff] = useState(false);
  const phaseRef = useRef(start);
  const v = { ti: useRef(null), tm: useRef(null), ci: useRef(null), mt: useRef(null) };
  const btns = useRef([]);
  const song = useRef(null);
  const reduce = useRef(false);
  const t = useT();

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
    reduce.current = prefersReduced();
    setMusicOff(titleMusicOff());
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
        setTimeout(finish, ((tm.duration || 3) + 1.2) * 1000); // cadangan: video macet di browser in-app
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
        setTimeout(finish, ((mt.duration || 3) + 1.2) * 1000); // cadangan: video macet di browser in-app
      })
      .catch(finish);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- pilih item ----------
  const choose = (i) => {
    const p = phaseRef.current;
    if ((p !== "menu" && p !== "menuIn") || picked >= 0) return;
    const href = ITEMS[i][0];
    setAct(i);
    setPicked(i);
    set("leaving");
    playSfx("click");
    if (href === "#opening") (song.current?.stop(), setFade(true));
    else song.current?.stop(1100); // lagu judul memudar; sesudah loading Color Your Night naik (crossfade, Intro.jsx)
    const r = btns.current[i]?.getBoundingClientRect();
    const pt = r ? { x: r.left + r.width * 0.25, y: r.top + r.height / 2 } : undefined;
    setTimeout(() => onChoose(href, pt), 160);
  };
  const move = (i) => {
    const n = (i + ITEMS.length) % ITEMS.length;
    if (n === act) return;
    setAct(n);
    playSfx("move");
    btns.current[n]?.focus({ preventScroll: true });
  };

  // keyboard global selama layar judul aktif
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === "Enter" || e.key === " ") && e.target?.closest?.(".ts-mute")) return; // Enter/Spasi di tombol musik = toggle, bukan "any button"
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
        <button type="button" className="ts-press" onClick={toMenu} tabIndex={titleOn ? 0 : -1} aria-label={t("ts.pressAria")}>
          <span>Press</span>
          <span>Any</span>
          <span>Button</span>
        </button>
        {needTap && !musicOff ? <p className="ts-sound"><T k="ts.tap" /></p> : null}
      </section>
      <Logo className="ts-logo-a" title="VEA" />
      {/* matikan lagu layar judul (bukan Jukebox); tampil di layar judul & start menu */}
      <button
        type="button"
        className={`ts-mute${musicOff ? " is-off" : ""}`}
        aria-pressed={!musicOff}
        aria-label={t("ts.music.aria")}
        title={t("ts.music.aria")}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => {
          const next = !musicOff;
          setMusicOff(next);
          song.current?.setMuted(next);
          playSfx("move");
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 18V5l11-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="17" cy="16" r="3" />
          {musicOff ? <path className="x" d="M2 2l20 20" /> : null}
        </svg>

      </button>
      {/* bahasa: tombol bulat sejajar tombol musik, klik = ganti ID <-> EN */}
      <button
        type="button"
        className="ts-langbtn"
        aria-label={t("ts.lang.aria")}
        title={t("ts.lang.aria")}
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setLang(getLang() === "en" ? "id" : "en");
          playSfx("move");
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.6 2.8 3.8 5.8 3.8 9s-1.2 6.2-3.8 9c-2.6-2.8-3.8-5.8-3.8-9S9.4 5.8 12 3z" />
        </svg>
        <b className="ts-lb-id">ID</b>
        <b className="ts-lb-en">EN</b>
      </button>
      {/* Environment B: start menu di dalam kelas */}
      <nav className="ts-menu" aria-label="Start menu" aria-hidden={!menuOn}>
        {/* logo dimiringkan 3D seperti papan nama di dinding kelas (P3R); .ts-brand mengatur masuk/keluar */}
        <div className="ts-brand">
          <div className="ts-brand-3d">
            <Logo className="ts-logo-b" title="VEA" />
            <span>Vassell PORTOFOLIO</span>
          </div>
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
                aria-describedby="ts-desc"
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
        {/* deskripsi item aktif: tinggi dicadangkan, teks berganti dengan fade singkat */}
        <p id="ts-desc" className="ts-desc" aria-live="polite">
          <span key={act}>
            <T k={ITEMS[act][2]} />
          </span>
        </p>
        <div className="ts-foot">
          <p className="ts-hint">
            <kbd>Enter</kbd> <T k="key.select" /> <kbd>Esc</kbd> <T k="key.back" />
          </p>
        </div>
      </nav>
    </div>
  );
}
