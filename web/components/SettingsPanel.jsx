"use client";
// Settings di dalam menu cepat, bergaya layar CONFIG P3R (tata letak saja; tanpa aset game):
// strip Info kiri atas (penjelasan baris aktif), label rata kanan, baris aktif = bar putih + aksen merah,
// toggle ON/OFF berbentuk pil, teks raksasa di kiri bawah, panduan tombol di kanan bawah.
// Keyboard: Atas/Bawah pindah baris, Kiri/Kanan mengubah nilai, Enter/Spasi = toggle, Esc = kembali (di TitleMenu).
// Semua kontrol memakai sistem yang sudah ada (Jukebox lewat event p3:bgm-*, lib/sfx, lib/prefs, lib/i18n,
// lib/titleSong) dan tersimpan otomatis di localStorage.
import { useEffect, useRef, useState } from "react";
import T from "./T";
import Logo from "./Logo";
import { playSfx, isSfxOn, setSfxOn } from "../lib/sfx";
import { getMotion, setMotion, isDark, setTheme } from "../lib/prefs";
import { getLang, setLang } from "../lib/i18n";
import { TITLE_MUSIC_KEY, titleMusicOff } from "../lib/titleSong";
import { useT } from "../lib/useLang";

function readBgm() {
  const s = typeof window !== "undefined" ? window.__p3bgm : null;
  if (s) return { on: !!s.playing, vol: s.volume };
  let vol = 0.5;
  let on = false;
  try {
    const p = JSON.parse(localStorage.getItem("p5:jukebox") || "{}");
    if (p && typeof p.vol === "number") vol = p.vol;
    on = sessionStorage.getItem("p5:bgm-off") !== "1" && !!p?.on;
  } catch {}
  return { on, vol };
}

function Pill({ value, opts, onPick, label }) {
  return (
    <div className="set-pill" role="group" aria-label={label}>
      {opts.map(([v, txt]) => (
        <button key={v} type="button" tabIndex={-1} aria-pressed={value === v} onClick={() => onPick(v)}>
          {txt}
        </button>
      ))}
    </div>
  );
}

export default function SettingsPanel({ onBack }) {
  const [bgm, setBgm] = useState({ on: false, vol: 0.5 });
  const [sfx, setSfx] = useState(true);
  const [motion, setMo] = useState("full");
  const [dark, setDk] = useState(false);
  const [lang, setLg] = useState("id");
  const [tmOff, setTmOff] = useState(false);
  const [cur, setCur] = useState(0);
  const rows = useRef([]);
  const t = useT();
  // teks untuk pembaca layar: "Label: Nilai"
  const say = (lk, val, opts) => {
    if (!opts) return `${t(lk)}: ${Math.round(val * 100)}%`;
    const o = opts.find(([v]) => v === val);
    const txt = o ? (typeof o[1] === "string" ? o[1] : t(o[1].props.k)) : "";
    return `${t(lk)}: ${txt}`;
  };

  useEffect(() => {
    const sync = () => {
      setBgm(readBgm());
      setSfx(isSfxOn());
      setMo(getMotion());
      setDk(isDark());
      setLg(getLang());
      setTmOff(titleMusicOff());
    };
    sync();
    const ev = ["p3:bgm-state", "p3:sfx", "p3:prefs", "p3:lang"];
    ev.forEach((e) => window.addEventListener(e, sync));
    rows.current[0]?.focus({ preventScroll: true });
    return () => ev.forEach((e) => window.removeEventListener(e, sync));
  }, []);

  const bgmSet = (d) => window.dispatchEvent(new CustomEvent("p3:bgm-set", { detail: d }));
  const setVol = (vol) => {
    vol = Math.max(0, Math.min(1, Math.round(vol * 100) / 100));
    setBgm((b) => ({ ...b, vol }));
    bgmSet({ vol });
  };

  // [kunci label, kunci deskripsi, nilai sekarang, pilihan | null (slider), setter]
  const ROWS = [
    ["set.language", "set.language.desc", lang, [["id", "Indonesia"], ["en", "English"]], (v) => setLang(v)],
    ["set.bgm", "set.bgm.desc", bgm.on ? "on" : "off", [["on", <T key="a" k="set.on" />], ["off", <T key="b" k="set.off" />]], (v) => (bgmSet({ on: v === "on" }), setBgm((b) => ({ ...b, on: v === "on" })))],
    ["set.volume", "set.volume.desc", bgm.vol, null, setVol],
    ["set.titleMusic", "set.titleMusic.desc", tmOff ? "off" : "on", [["on", <T key="a" k="set.on" />], ["off", <T key="b" k="set.off" />]], (v) => {
      try {
        localStorage.setItem(TITLE_MUSIC_KEY, v);
      } catch {}
      setTmOff(v === "off");
    }],
    ["set.sfx", "set.sfx.desc", sfx ? "on" : "off", [["on", <T key="a" k="set.on" />], ["off", <T key="b" k="set.off" />]], (v) => setSfxOn(v === "on")],
    ["set.motion", "set.motion.desc", motion, [["full", <T key="a" k="set.full" />], ["reduced", <T key="b" k="set.reduced" />]], (v) => setMotion(v)],
    ["set.theme", "set.theme.desc", dark ? "dark" : "light", [["dark", <T key="a" k="set.dark" />], ["light", <T key="b" k="set.light" />]], (v) => setTheme(v === "dark")],
  ];

  const pick = (i, v) => {
    const r = ROWS[i];
    if (r[2] === v) return;
    r[4](v);
    playSfx("click");
  };
  // Kiri/Kanan: geser pilihan (atau volume ±5%); Enter: ganti ke pilihan berikutnya
  const step = (i, dir) => {
    const [, , val, opts] = ROWS[i];
    if (!opts) return setVol(val + dir * 0.05);
    const k = opts.findIndex(([v]) => v === val);
    const n = dir === 0 ? (k + 1) % opts.length : Math.max(0, Math.min(opts.length - 1, k + dir));
    pick(i, opts[n][0]);
  };
  const go = (i) => {
    const n = (i + ROWS.length) % ROWS.length;
    setCur(n);
    playSfx("move");
    rows.current[n]?.focus({ preventScroll: false });
  };
  const onKey = (e) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "s" || k === "S") (e.preventDefault(), go(cur + 1));
    else if (k === "ArrowUp" || k === "w" || k === "W") (e.preventDefault(), go(cur - 1));
    else if (k === "ArrowLeft" || k === "a" || k === "A") (e.preventDefault(), step(cur, -1));
    else if (k === "ArrowRight" || k === "d" || k === "D") (e.preventDefault(), step(cur, 1));
    else if ((k === "Enter" || k === " ") && e.target.classList?.contains("set-row")) (e.preventDefault(), step(cur, 0));
  };

  return (
    <section className="tm-set" aria-label="Settings" onKeyDown={onKey}>
      <i className="set-bg" aria-hidden="true" />
      <div aria-hidden="true">
        <Logo className="set-mark" title="" />
      </div>
      <p className="set-info" aria-live="polite">
        <span className="set-info-tag">Info</span>
        <span key={cur} className="set-info-t">
          <T k={ROWS[cur][1]} />
        </span>
      </p>

      <div className="set-list" role="list">
        <i className="set-scroll" aria-hidden="true" style={{ "--p": cur / (ROWS.length - 1) }} />
        {ROWS.map(([lk, , val, opts], i) => (
          <div
            key={lk}
            ref={(el) => (rows.current[i] = el)}
            role="listitem"
            tabIndex={i === cur ? 0 : -1}
            className={`set-row${i === cur ? " on" : ""}`}
            aria-label={say(lk, val, opts)}
            style={{ "--i": i }}
            onFocus={() => setCur(i)}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse" || i === cur) return;
              setCur(i);
              playSfx("move");
              rows.current[i]?.focus({ preventScroll: true }); // fokus ikut kursor supaya keyboard & mouse tidak berselisih
            }}
          >
            <span className="set-l">
              <T k={lk} />
            </span>
            <div className="set-c">
              {opts ? (
                <Pill label={lk} value={val} opts={opts} onPick={(v) => (setCur(i), pick(i, v))} />
              ) : (
                <div className="set-vol">
                  <input
                    className="set-range"
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    tabIndex={-1}
                    value={Math.round(val * 100)}
                    style={{ "--v": `${Math.round(val * 100)}%` }}
                    aria-label="Volume"
                    onPointerDown={() => setCur(i)}
                    onChange={(e) => setVol(Number(e.target.value) / 100)}
                  />
                  <output className="set-out">{Math.round(val * 100)}</output>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="set-big" aria-hidden="true">
        <T k="set.title" />
      </p>

      <div className="set-guide">
        <p className="set-q">
          <T k="set.q" />
        </p>
        <small>
          <T k="set.saved" />
        </small>
        <p className="set-keys">
          <span>
            <kbd>←→</kbd> <T k="set.change" />
          </span>
          <button type="button" className="set-back" onClick={onBack}>
            <kbd>Esc</kbd> <T k="key.back" />
          </button>
        </p>
      </div>
    </section>
  );
}
