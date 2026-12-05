"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MusicButton, PanelButton } from "./MusicButton";
import { isSfxOn, setSfxOn, playSfx } from "../lib/sfx";
import { sharedAudio, samePath } from "../lib/bgm";
import { IconClose, IconNext, IconPause, IconPlay, IconPrev, IconShuffle } from "./Icons";
import T, { ax } from "./T";

const KEY = "p5:jukebox";

function readPrefs() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") || {};
  } catch {
    return {};
  }
}
function writePrefs(p) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
}

// Fisher-Yates. `avoidFirst`: indeks yang tidak boleh jadi elemen pertama (cegah lagu sama berurutan).
function shuffled(n, avoidFirst = -1) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (n > 1 && a[0] === avoidFirst) {
    const j = 1 + Math.floor(Math.random() * (n - 1));
    [a[0], a[j]] = [a[j], a[0]];
  }
  return a;
}

const fmt = (s) => {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};
const toSeconds = (d) => {
  if (typeof d === "number") return d;
  const m = /^(\d+):(\d{1,2})$/.exec(String(d ?? ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
};

const CTRL =
  "grid h-11 w-11 -skew-x-12 place-items-center border-[3px] border-[#ecf3fe] bg-[#050a15] text-[#ecf3fe] transition-colors duration-100 hover:bg-[#ecf3fe] hover:text-[#050a15]";

export default function Jukebox({ tracks, autoStart = false, initialOpen = false }) {
  const n = tracks.length;
  const audioRef = useRef(null);
  const queue = useRef({ order: [], pos: 0 });
  const want = useRef(autoStart && n > 0); // play otomatis setelah klik user di placeholder
  const api = useRef({});

  const [init] = useState(readPrefs);
  // Bila intro sudah memutar lagu di elemen audio bersama, lanjutkan lagu itu (bukan preferensi tersimpan).
  const [current, setCurrent] = useState(() => {
    const a = sharedAudio();
    const adopted = tracks.findIndex((t) => samePath(a, t.file));
    return adopted >= 0 ? adopted : Math.max(0, tracks.findIndex((t) => t.file === init.track));
  });
  const [playing, setPlaying] = useState(() => {
    const a = sharedAudio();
    return !!a && !!a.src && !a.paused && !a.muted;
  });
  const [open, setOpen] = useState(initialOpen || n === 0);
  const [shuffleOn, setShuffleOn] = useState(!!init.shuffle);
  const [volume, setVolume] = useState(init.v === 2 && typeof init.vol === "number" ? init.vol : 0.4); // bawaan: sinkron dengan volume opening
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [failed, setFailed] = useState([]);
  const [sfx, setSfx] = useState(isSfxOn);

  const track = tracks[current];
  const empty = n === 0 || failed.length >= n;

  // ---- antrian (urutan putar) ----
  function build(start, sh) {
    queue.current = sh
      ? { order: [start, ...shuffled(n).filter((i) => i !== start)], pos: 0 }
      : { order: Array.from({ length: n }, (_, i) => i), pos: start };
  }
  function advance(dir, bad = failed) {
    if (!queue.current.order.length) build(current, shuffleOn);
    const q = queue.current;
    const len = q.order.length;
    for (let k = 0; k < len; k++) {
      let p = q.pos + dir;
      if (p >= len) {
        p = 0;
        if (shuffleOn) q.order = shuffled(len, q.order[len - 1]); // putaran baru, tanpa ulang lagu terakhir
      } else if (p < 0) p = len - 1;
      q.pos = p;
      if (!bad.includes(q.order[p])) return q.order[p];
    }
    return -1;
  }
  function go(idx) {
    if (idx < 0) return;
    want.current = true;
    setTime(0);
    setDur(0);
    if (audioRef.current) audioRef.current.muted = false;
    if (idx === current) {
      const a = audioRef.current;
      if (a) {
        a.currentTime = 0;
        a.play().catch(() => {});
      }
    } else setCurrent(idx);
  }

  // ---- aksi ----
  function toggle(force) {
    const a = audioRef.current;
    if (!a || empty) return setOpen(true);
    const shouldPlay = force ?? (a.paused || a.muted); // intro bisa meninggalkan lagu berjalan senyap
    // ingat pilihan pengunjung selama sesi ini: kalau musik sengaja dimatikan, refresh tidak menyalakannya lagi
    try {
      if (shouldPlay) sessionStorage.removeItem("p5:bgm-off");
      else sessionStorage.setItem("p5:bgm-off", "1");
      localStorage.setItem("vea:music", shouldPlay ? "on" : "off"); // pilihan pengunjung diingat antar kunjungan
    } catch {}
    if (shouldPlay) {
      want.current = true;
      a.muted = false;
      if (a.volume < 0.02 && volume >= 0.02) a.volume = volume;
      a.play().catch(() => setPlaying(false));
    } else {
      want.current = false;
      a.pause();
    }
  }
  const next = () => go(advance(1));
  const prev = () => {
    const a = audioRef.current;
    if (a && a.currentTime > 3) a.currentTime = 0;
    else go(advance(-1));
  };
  function pick(i) {
    build(i, shuffleOn);
    go(i);
  }
  function toggleShuffle() {
    const sh = !shuffleOn;
    setShuffleOn(sh);
    build(current, sh);
  }
  function onError() {
    // File rusak / hilang: tandai, lompat ke lagu berikutnya yang bisa diputar.
    const nf = failed.includes(current) ? failed : [...failed, current];
    setFailed(nf);
    const idx = advance(1, nf);
    if (idx < 0 || idx === current) {
      want.current = false;
      setPlaying(false);
    } else go(idx);
  }

  // Handler terbaru untuk Media Session & event audio (dipanggil dari luar render)
  useEffect(() => {
    api.current = { toggle, next, prev, onError, open };
  });

  // Pasang event ke elemen audio bersama (lihat lib/bgm.js)
  useEffect(() => {
    if (n === 0) return;
    const a = sharedAudio();
    audioRef.current = a;
    const on = {
      play: () => {
        // lagu bisa diganti dari luar (mis. lagu menu pembuka diteruskan ke sini): ikuti lagu yang sedang diputar
        const i = tracks.findIndex((t) => samePath(a, t.file));
        if (i >= 0) setCurrent((c) => (c === i ? c : i));
        setPlaying(!a.muted);
      },
      pause: () => setPlaying(false),
      volumechange: () => !a.paused && setPlaying(!a.muted),
      ended: () => api.current.next(),
      error: () => api.current.onError(),
      timeupdate: () => api.current.open && setTime(a.currentTime),
      loadedmetadata: () => setDur(a.duration),
    };
    Object.entries(on).forEach(([k, f]) => a.addEventListener(k, f));
    if (Number.isFinite(a.duration)) setDur(a.duration);
    if (!a.paused) want.current = true;
    return () => Object.entries(on).forEach(([k, f]) => a.removeEventListener(k, f));
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ganti sumber saat lagu berganti; lagu yang sudah dimuat intro tidak dimuat ulang.
  const file = track?.file;
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !file) return;
    if (!samePath(a, file)) a.src = file;
    // lagu Dark Hour diulang terus selama Dark Hour (DarkHour.jsx); lagu lain tidak
    a.loop = file === "/music/dark-hour.mp3" && document.documentElement.classList.contains("darkhour");
    if (want.current && a.paused) a.play().catch(() => setPlaying(false));
  }, [file]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume, n]);

  useEffect(() => {
    writePrefs({ v: 2, vol: volume, shuffle: shuffleOn, track: track?.file, on: playing });
  }, [volume, shuffleOn, track, playing]);

  // Settings (menu cepat) memakai kontroler yang sama: "p3:bgm-set" {on?, vol?} masuk, "p3:bgm-state" keluar.
  useEffect(() => {
    window.__p3bgm = { playing, volume, n };
    window.dispatchEvent(new CustomEvent("p3:bgm-state", { detail: window.__p3bgm }));
  }, [playing, volume, n]);
  useEffect(() => {
    const onSet = (e) => {
      const d = e.detail || {};
      if (typeof d.vol === "number") setVolume(Math.max(0, Math.min(1, d.vol)));
      if (typeof d.on === "boolean") api.current.toggle(d.on);
    };
    const onSfx = (e) => setSfx(!!e.detail);
    window.addEventListener("p3:bgm-set", onSet);
    window.addEventListener("p3:sfx", onSfx);
    return () => {
      window.removeEventListener("p3:bgm-set", onSet);
      window.removeEventListener("p3:sfx", onSfx);
    };
  }, []);

  // Media Session: judul/artis di lock screen + tombol hardware
  useEffect(() => {
    if (!("mediaSession" in navigator) || !track) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: "Original OST",
      artwork: track.cover ? [{ src: track.cover }] : [],
    });
    const set = (action, fn) => {
      try {
        navigator.mediaSession.setActionHandler(action, fn);
      } catch {}
    };
    set("play", () => api.current.toggle(true));
    set("pause", () => api.current.toggle(false));
    set("previoustrack", () => api.current.prev());
    set("nexttrack", () => api.current.next());
    return () => ["play", "pause", "previoustrack", "nexttrack"].forEach((a) => set(a, null));
  }, [track]);
  useEffect(() => {
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [playing]);

  // Esc menutup panel
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const total = dur || toSeconds(track?.duration);
  const pct = total ? Math.min(100, (time / total) * 100) : 0;

  return (
    <>
      <div data-bgm className="fixed bottom-4 right-4 z-50 flex items-end gap-2">
        <PanelButton open={open} onClick={() => setOpen((o) => !o)} />
        <MusicButton playing={playing} armed={!!init.on} onClick={() => toggle()} />
      </div>

      {open && (
        <section data-bgm id="jukebox-panel" aria-label="Jukebox" className="jb fixed bottom-24 right-3 z-50 w-[min(94vw,26rem)]">
          {/* Judul gaya potongan majalah, menempel di tepi atas panel */}
          <h2
            aria-label="Jukebox"
            className="absolute -left-3 -top-7 z-10 flex items-end font-display font-black uppercase italic leading-none tracking-tighter"
          >
            <span aria-hidden="true" className="-rotate-3 -skew-x-12 bg-[#ecf3fe] px-3 py-1 text-3xl text-[#050a15] shadow-[3px_3px_0_#004dd1]">
              Juke
            </span>
            <span aria-hidden="true" className="-ml-1 rotate-2 -skew-x-12 bg-[#050a15] px-3 py-1 text-3xl text-[#ecf3fe] shadow-[3px_3px_0_#004dd1]">
              Box
            </span>
            <span aria-hidden="true" className="-ml-1 -rotate-1 -skew-x-12 bg-[#ecf3fe] px-2 py-0.5 font-sans text-[11px] font-black text-[#050a15] shadow-[2px_2px_0_#004dd1]">
              BGM
            </span>
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            {...ax("Tutup Jukebox", "Close Jukebox")}
            className="absolute -right-2 -top-5 z-10 grid h-10 w-10 -skew-x-12 place-items-center border-[3px] border-[#ecf3fe] bg-[#050a15] text-[#ecf3fe] transition-colors duration-100 hover:bg-[#ecf3fe] hover:text-[#050a15]"
          >
            <span className="skew-x-12">
              <IconClose />
            </span>
          </button>

          <div className="jb-body max-h-[calc(100svh-8rem)] overflow-y-auto px-6 pb-8 pt-9">
            {empty ? (
              <div className="py-4">
                <p className="inline-block -skew-x-12 bg-[#050a15] px-3 py-1 font-display text-2xl font-black uppercase italic tracking-tighter">
                  <span className="inline-block skew-x-12">No tracks yet</span>
                </p>
                <p className="mt-3 text-sm font-bold">
                  <T id="Taruh file .mp3 di web/public/music lalu daftarkan di playlist.json." en="Put .mp3 files in web/public/music and register them in playlist.json." />
                </p>
              </div>
            ) : (
              <>
                <span className="inline-block -skew-x-12 bg-[#ecf3fe] px-2 py-0.5 text-[11px] font-black uppercase italic tracking-tighter text-[#050a15]">
                  <span className="inline-block skew-x-12">{playing ? "Now playing" : "Paused"}</span>
                </span>
                <div className="mt-2 flex items-center gap-3">
                  {track.cover && (
                    <Image
                      src={track.cover}
                      alt=""
                      width={56}
                      height={56}
                      unoptimized
                      className="h-14 w-14 shrink-0 border-[3px] border-[#ecf3fe] object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1 -skew-x-12 bg-[#050a15] px-4 py-2 shadow-[5px_5px_0_#ecf3fe]">
                    <p className="skew-x-12 truncate font-display text-xl font-black uppercase italic leading-tight tracking-tighter text-[#ecf3fe]">
                      {track.title}
                    </p>
                    {track.artist && (
                      <p className="skew-x-12 truncate text-xs font-bold uppercase tracking-tight text-[#ecf3fe]/80">
                        {track.artist}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <input
                    type="range"
                    className="p5-range"
                    {...ax("Posisi lagu", "Track position")}
                    min={0}
                    max={Math.max(1, Math.floor(dur))}
                    step={1}
                    value={Math.min(Math.floor(time), Math.max(1, Math.floor(dur)))}
                    disabled={!dur}
                    style={{ "--p": `${pct}%` }}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (audioRef.current) audioRef.current.currentTime = v;
                      setTime(v);
                    }}
                  />
                  <div className="flex justify-between text-xs font-black italic tabular-nums">
                    <span>{fmt(time)}</span>
                    <span>{fmt(total)}</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <button type="button" onClick={prev} {...ax("Lagu sebelumnya", "Previous track")} className={CTRL}>
                    <span className="skew-x-12">
                      <IconPrev />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle()}
                    {...ax(playing ? "Jeda" : "Putar", playing ? "Pause" : "Play")}
                    className={`${CTRL} !h-12 !w-16 !border-[#050a15] !bg-[#ecf3fe] !text-[#050a15] hover:!border-[#ecf3fe] hover:!bg-[#050a15] hover:!text-[#ecf3fe]`}
                  >
                    <span className="skew-x-12">{playing ? <IconPause /> : <IconPlay />}</span>
                  </button>
                  <button type="button" onClick={next} {...ax("Lagu berikutnya", "Next track")} className={CTRL}>
                    <span className="skew-x-12">
                      <IconNext />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleShuffle}
                    {...ax("Acak urutan lagu", "Shuffle tracks")}
                    aria-pressed={shuffleOn}
                    className={`${CTRL} ${shuffleOn ? "!bg-[#ecf3fe] !text-[#050a15]" : ""}`}
                  >
                    <span className="skew-x-12">
                      <IconShuffle />
                    </span>
                  </button>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <label className="flex min-w-0 flex-1 items-center gap-3 text-xs font-black uppercase italic tracking-tighter">
                    Vol
                    <input
                      type="range"
                      className="p5-range"
                      aria-label="Volume"
                      min={0}
                      max={1}
                      step={0.05}
                      value={volume}
                      style={{ "--p": `${volume * 100}%` }}
                      onChange={(e) => setVolume(Number(e.target.value))}
                    />
                  </label>
                  <button
                    type="button"
                    aria-pressed={sfx}
                    {...ax("Efek suara (SFX)", "Sound effects (SFX)")}
                    onClick={() => {
                      const v = !sfx;
                      setSfx(v);
                      setSfxOn(v);
                      if (v) playSfx("click");
                    }}
                    className={`shrink-0 -skew-x-12 border-[3px] border-[#ecf3fe] px-3 py-1 text-xs font-black uppercase italic tracking-tighter transition-colors duration-100 hover:bg-[#ecf3fe] hover:text-[#050a15] ${
                      sfx ? "bg-[#ecf3fe] text-[#050a15]" : "bg-[#050a15] text-[#ecf3fe]"
                    }`}
                  >
                    <span className="inline-block skew-x-12">SFX {sfx ? "ON" : "OFF"}</span>
                  </button>
                </div>

                {/* Daftar lagu: baris miring bertingkat seperti menu BGM */}
                <ol className="mt-5 max-h-48 space-y-1.5 overflow-y-auto py-1 pr-2">
                  {tracks.map((t, i) => {
                    const active = i === current;
                    const bad = failed.includes(i);
                    return (
                      <li key={t.file} style={{ marginLeft: `${(i % 4) * 8}px` }}>
                        <button
                          type="button"
                          disabled={bad}
                          onClick={() => pick(i)}
                          aria-current={active ? "true" : undefined}
                          className={`flex w-full -skew-x-12 items-center gap-3 px-3 py-2 text-left font-display text-sm font-black uppercase italic tracking-tighter transition-[background-color,color,transform] duration-100 ${
                            active
                              ? "translate-x-2 bg-[#050a15] text-[#ecf3fe] shadow-[4px_4px_0_#ecf3fe]"
                              : "text-[#ecf3fe] hover:translate-x-1 hover:bg-[#ecf3fe] hover:text-[#050a15]"
                          } ${bad ? "line-through opacity-50" : ""}`}
                        >
                          <span
                            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] tabular-nums ${
                              active ? "bg-[#004dd1] text-[#ecf3fe]" : "bg-[#ecf3fe] text-[#050a15]"
                            }`}
                          >
                            <span className="skew-x-12">{i + 1}</span>
                          </span>
                          <span className="min-w-0 flex-1 skew-x-12 truncate">{t.title}</span>
                          <span className="shrink-0 skew-x-12 text-xs tabular-nums">{t.duration}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </div>
        </section>
      )}
    </>
  );
}
