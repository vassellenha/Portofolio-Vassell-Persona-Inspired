"use client";
// Settings di dalam menu cepat: Bahasa, Background Music (+volume), Sound Effects, Motion, Theme.
// Semua kontrol memakai sistem yang sudah ada (Jukebox lewat event p3:bgm-*, lib/sfx, lib/prefs, lib/i18n),
// berlaku langsung dan tersimpan otomatis di localStorage.
import { useEffect, useRef, useState } from "react";
import LangSwitch from "./LangSwitch";
import T from "./T";
import { playSfx, isSfxOn, setSfxOn } from "../lib/sfx";
import { getMotion, setMotion, isDark, setTheme } from "../lib/prefs";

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

function Row({ label, children }) {
  return (
    <div className="set-row">
      <span className="set-l">{label}</span>
      <div className="set-c">{children}</div>
    </div>
  );
}

function Seg({ value, opts, onPick, label }) {
  return (
    <div className="set-seg" role="group" aria-label={label}>
      {opts.map(([v, txt]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onPick(v)}>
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
  const first = useRef(null);

  useEffect(() => {
    const sync = () => {
      setBgm(readBgm());
      setSfx(isSfxOn());
      setMo(getMotion());
      setDk(isDark());
    };
    sync();
    window.addEventListener("p3:bgm-state", sync);
    window.addEventListener("p3:sfx", sync);
    window.addEventListener("p3:prefs", sync);
    first.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("p3:bgm-state", sync);
      window.removeEventListener("p3:sfx", sync);
      window.removeEventListener("p3:prefs", sync);
    };
  }, []);

  const bgmSet = (d) => window.dispatchEvent(new CustomEvent("p3:bgm-set", { detail: d }));
  const click = (fn) => (v) => {
    playSfx("click");
    fn(v);
  };

  return (
    <section className="tm-set" aria-label="Settings">
      <h2 className="set-h">
        <T k="set.title" />
      </h2>
      <Row label={<T k="set.language" />}>
        <LangSwitch className="set-lang" />
      </Row>
      <Row label={<T k="set.bgm" />}>
        <Seg
          label="Background Music"
          value={bgm.on ? "on" : "off"}
          opts={[
            ["on", <T key="a" k="set.on" />],
            ["off", <T key="b" k="set.off" />],
          ]}
          onPick={click((v) => {
            bgmSet({ on: v === "on" });
            setBgm((b) => ({ ...b, on: v === "on" }));
          })}
        />
      </Row>
      <Row label={<T k="set.volume" />}>
        <input
          ref={first}
          className="set-range"
          type="range"
          min="0"
          max="100"
          step="1"
          value={Math.round(bgm.vol * 100)}
          aria-label="Volume"
          onChange={(e) => {
            const vol = Number(e.target.value) / 100;
            setBgm((b) => ({ ...b, vol }));
            bgmSet({ vol });
          }}
        />
        <output className="set-out">{Math.round(bgm.vol * 100)}%</output>
      </Row>
      <Row label={<T k="set.sfx" />}>
        <Seg
          label="Sound Effects"
          value={sfx ? "on" : "off"}
          opts={[
            ["on", <T key="a" k="set.on" />],
            ["off", <T key="b" k="set.off" />],
          ]}
          onPick={(v) => {
            setSfxOn(v === "on");
            if (v === "on") playSfx("click");
          }}
        />
      </Row>
      <Row label={<T k="set.motion" />}>
        <Seg
          label="Motion Effects"
          value={motion}
          opts={[
            ["full", <T key="a" k="set.full" />],
            ["reduced", <T key="b" k="set.reduced" />],
          ]}
          onPick={click(setMotion)}
        />
      </Row>
      <Row label={<T k="set.theme" />}>
        <Seg
          label="Theme"
          value={dark ? "dark" : "light"}
          opts={[
            ["dark", <T key="a" k="set.dark" />],
            ["light", <T key="b" k="set.light" />],
          ]}
          onPick={click((v) => setTheme(v === "dark"))}
        />
      </Row>
      <p className="set-note">
        <T k="set.saved" />
      </p>
      <button type="button" className="set-back" onClick={onBack}>
        <T k="btn.back" />
      </button>
    </section>
  );
}
