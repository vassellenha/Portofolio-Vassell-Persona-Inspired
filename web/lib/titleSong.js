// Lagu layar judul ("Because I Will Protect You"): diputar elemen <audio> sendiri selama layar judul / start menu.
// - Dicoba langsung; kalau browser menolak, menyusul di klik / tombol / sentuhan pertama (tanpa autoplay paksa).
// - stop(): memudar lalu berhenti (dipakai saat Opening diputar atau intro selesai).
// - handoff(): dipindah ke elemen audio bersama (lib/bgm) di posisi yang sama, supaya Jukebox meneruskannya
//   setelah pengunjung masuk ke portofolio (Resume / pilih section).
import { sharedAudio, fadeOutShared } from "./bgm";
import { playSfx } from "./sfx";

export const TITLE_SONG = "/music/title-screen.mp3";
// pilihan pengunjung untuk lagu layar judul saja (terpisah dari Jukebox); disimpan antar kunjungan
export const TITLE_MUSIC_KEY = "vea:title-music";
// Musik bawaan MATI: lagu judul hanya berbunyi kalau pengunjung pernah menyalakan musik ("vea:music" = on).
export const titleMusicOff = () => {
  try {
    return localStorage.getItem("vea:music") !== "on";
  } catch {
    return true;
  }
};

export function startTitleSong({ onNeedTap, openSfx = true } = {}) {
  let vol = 0.38;
  let muted = titleMusicOff();
  try {
    const pf = JSON.parse(localStorage.getItem("p5:jukebox") || "{}");
    if (pf && pf.v === 2 && typeof pf.vol === "number") vol = Math.min(0.6, pf.vol * 1.4);
    if (sessionStorage.getItem("p5:bgm-off") === "1") vol = 0;
  } catch {}
  // kembali dari portofolio: lagu Jukebox (mis. Color Your Night) memudar, lagu judul naik (crossfade)
  fadeOutShared(1000);
  const a = new Audio(TITLE_SONG);
  a.loop = true;
  a.preload = "auto";
  a.volume = 0;
  let stopped = false;
  let handed = false;
  let raf = 0;
  const EV = ["pointerdown", "keydown", "touchend"];
  const off = () => EV.forEach((e) => window.removeEventListener(e, tryPlay, true));
  function fadeTo(target, ms) {
    cancelAnimationFrame(raf);
    const v0 = a.volume;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.max(0, Math.min(1, (now - t0) / ms));
      a.volume = Math.max(0, Math.min(1, v0 + (target - v0) * k));
      if (k < 1) raf = requestAnimationFrame(step);
      else if (target === 0) a.pause();
    };
    raf = requestAnimationFrame(step);
  }
  function tryPlay() {
    if (stopped || muted || !vol || !a.paused) return;
    a.play()
      .then(() => {
        off();
        onNeedTap?.(false);
        if (openSfx) playSfx("open");
        fadeTo(vol, 1600);
      })
      .catch(() => onNeedTap?.(true));
  }
  EV.forEach((e) => window.addEventListener(e, tryPlay, true));
  tryPlay();

  const stop = (ms = 450) => {
    if (stopped || handed) return;
    stopped = true;
    off();
    fadeTo(0, ms);
  };
  const handoff = () => {
    if (stopped || a.paused || !a.volume) return stop();
    handed = true;
    off();
    cancelAnimationFrame(raf);
    const s = sharedAudio();
    if (!s) return;
    s.pause();
    s.loop = false;
    s.muted = false;
    s.volume = a.volume;
    s.src = TITLE_SONG;
    const pos = a.currentTime;
    const done = () => {
      stopped = true;
      a.pause();
    };
    const go = () => {
      try {
        s.currentTime = Math.min(pos + 0.25, (s.duration || pos + 1) - 0.5);
      } catch {}
      s.play().then(done).catch(done);
    };
    if (s.readyState >= 1) go();
    else s.addEventListener("loadedmetadata", go, { once: true });
    s.load();
    setTimeout(() => !stopped && done(), 2500); // jaring pengaman
  };
  // matikan / nyalakan lagu judul tanpa menyentuh Jukebox
  const setMuted = (m) => {
    muted = !!m;
    try {
      localStorage.setItem(TITLE_MUSIC_KEY, muted ? "off" : "on");
      localStorage.setItem("vea:music", muted ? "off" : "on");
      if (muted) sessionStorage.setItem("p5:bgm-off", "1");
      else sessionStorage.removeItem("p5:bgm-off");
    } catch {}
    if (stopped || handed) return;
    if (muted) {
      off();
      onNeedTap?.(false);
      fadeTo(0, 300);
    } else {
      if (!vol) vol = 0.38;
      cancelAnimationFrame(raf);
      a.play()
        .then(() => (onNeedTap?.(false), fadeTo(vol, 900)))
        .catch(() => onNeedTap?.(true));
    }
  };
  return { el: a, tryPlay, stop, handoff, setMuted, isHanded: () => handed };
}
