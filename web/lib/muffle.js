// Musik teredam "di bawah air" selama menu cepat (M) terbuka, lalu jernih lagi saat menu ditutup.
// Memakai filter low-pass yang sama dengan opening (audio.__lp): elemen audio bersama hanya bisa disambungkan
// ke Web Audio sekali, jadi node-nya disimpan di elemen dan dipakai ulang oleh Intro, Jukebox, dan menu.
import { sharedAudio } from "./bgm";
import { sfxOutput } from "./sfx";

const OPEN_HZ = 520; // seberapa "tenggelam" suaranya saat menu terbuka
const OPEN_VOL = 0.75; // sedikit dipelankan juga, seperti terdengar dari balik air

function lowpass(a) {
  if (!a) return null;
  if (a.__lp) return a.__lp;
  const o = sfxOutput();
  if (!o) return null;
  try {
    const src = o.ctx.createMediaElementSource(a);
    const f = o.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.Q.value = 0.9;
    f.frequency.value = 20000;
    const g = o.ctx.createGain();
    g.gain.value = 1;
    src.connect(f).connect(g).connect(o.ctx.destination);
    a.__lp = f;
    a.__lpGain = g;
    return f;
  } catch {
    return null;
  }
}

/** on = true: musik meredam pelan (~0,35 s). on = false: kembali jernih (~0,45 s). */
export function setMenuMuffle(on) {
  if (typeof window === "undefined") return;
  const a = sharedAudio();
  if (!a) return;
  // musik mati / belum pernah diputar: tidak perlu menyambung apa pun
  if (on && (a.paused || !a.src)) return;
  const f = lowpass(a);
  if (!f) return;
  const ctx = f.context;
  if (ctx.state === "suspended") ctx.resume?.();
  const now = ctx.currentTime;
  f.frequency.cancelScheduledValues(now);
  f.frequency.setTargetAtTime(on ? OPEN_HZ : 20000, now, on ? 0.09 : 0.12);
  const g = a.__lpGain;
  if (g) {
    g.gain.cancelScheduledValues(now);
    g.gain.setTargetAtTime(on ? OPEN_VOL : 1, now, on ? 0.09 : 0.12);
  }
}
