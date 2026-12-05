// SFX antarmuka Persona 3 Reload: satu file per jenis bunyi di public/sfx/<nama>.mp3, diputar lewat Web Audio API.
// Sumber bunyi: paket "Persona 3 Reload SFX" (DeckThemes, suara milik ATLUS), dipetakan dari nama event UI-nya:
//   click = default_activation, open = side_menu_fly_in, flip = tab_transition_01, hit = launch_game,
//   miss = bumper_end_02, perfect = toast, rankup = achievement_toast, secret = out_of_game_detail.
// Tanpa library. Bisa dimatikan dari panel Jukebox (tombol SFX) atau Settings di menu cepat. Hanya aktif setelah interaksi user.
// Untuk mengganti bunyi, cukup timpa file mp3 dengan nama yang sama.
const KEY = "p5:sfx"; // kunci lama dipertahankan supaya setelan user tidak hilang
const NAMES = ["click", "move", "open", "flip", "hit", "miss", "perfect", "rankup", "secret"];
const GAIN = 1; // file sudah disamakan kerasnya (puncak ~ -5 dB), jangan > 1 supaya tidak pecah

// Volume relatif per bunyi (1 = penuh). Klik dipelankan karena paling sering terdengar.
const VOL = {
  click: 0.4,
  move: 0.35, // kursor pindah di menu pembuka (deck_ui_navigation)
  open: 0.7,
  flip: 0.75,
  hit: 0.85,
  miss: 0.75,
  perfect: 0.85,
  rankup: 0.85,
  secret: 0.9,
};

let ctx = null;
let master = null;
const bufs = {};
let loading = false;
let pending = null; // { name, at } : bunyi yang diminta saat file masih dimuat
const live = new Set(); // bunyi yang sedang diputar (dibatasi supaya klik beruntun tidak menumpuk)

export function isSfxOn() {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
}
export function setSfxOn(on) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {}
  // Jukebox & Settings saling menyelaraskan tombol SFX lewat event ini
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("p3:sfx", { detail: !!on }));
}

function ac() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  if (!ctx) {
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = GAIN;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

// Dipakai intro: konteks audio + keluaran master yang sama dengan SFX lain.
export function sfxOutput() {
  try {
    const c = ac();
    return c ? { ctx: c, out: master } : null;
  } catch {
    return null;
  }
}

function fire(c, name) {
  const b = bufs[name] || bufs.click;
  if (!b) return;
  // klik memotong klik sebelumnya; bunyi lain boleh bertumpuk sampai 4
  live.forEach((s) => {
    if (s._n === name && (name === "click" || name === "move")) {
      try {
        s.stop();
      } catch {}
    }
  });
  if (live.size >= 4) {
    const old = live.values().next().value;
    try {
      old.stop();
    } catch {}
    live.delete(old);
  }
  const s = c.createBufferSource();
  s.buffer = b;
  s._n = name;
  const g = c.createGain();
  g.gain.value = VOL[name] ?? 0.8;
  s.connect(g).connect(master);
  s.onended = () => live.delete(s);
  live.add(s);
  s.start();
}

function load(c) {
  if (loading) return;
  loading = true;
  NAMES.forEach((n) => {
    fetch(`/sfx/${n}.mp3`)
      .then((r) => r.arrayBuffer())
      .then((d) => c.decodeAudioData(d))
      .then((b) => {
        bufs[n] = b;
        if (pending && pending.name === n && performance.now() - pending.at < 800 && isSfxOn()) {
          pending = null;
          fire(c, n);
        }
      })
      .catch(() => {});
  });
}

// Muat semua sample di interaksi pertama supaya klik berikutnya langsung berbunyi.
export function warmSfx() {
  try {
    const c = ac();
    if (c) load(c);
  } catch {}
}

if (typeof window !== "undefined") {
  const w = () => warmSfx();
  window.addEventListener("pointerdown", w, { once: true, passive: true });
  window.addEventListener("keydown", w, { once: true });
}

export function playSfx(name) {
  if (!isSfxOn()) return;
  try {
    const c = ac();
    if (!c) return;
    load(c);
    if (!bufs[name]) {
      pending = { name, at: performance.now() };
      return;
    }
    fire(c, name);
  } catch {}
}
