"use client";
// "Masuk Tartarus": mainan khusus Dark Hour (bukan daftar proyek). Naik lantai, ketemu Shadow, lawan.
// Rujukan P3R (desain & gambar sendiri, nama Shadow karangan sendiri):
// - layar SELECT TERMINAL di access point: daftar lantai, baris terpilih putih, "Nth Block";
// - 6 blok Tartarus dengan suasana warna berbeda (Thebel hijau, Arqa ungu, Yabbashah teal, Tziah emas,
//   Harabah merah neon, Adamah putih);
// - layar ANALYSIS Fuuka: tabel afinitas yang baru terbuka setelah dicoba (??? -> Wk / Rs / Nu);
// - serang kelemahan = "WEAK!" + "1 MORE!", Shadow kalah = Shuffle Time (pilih 1 dari 3 kartu).
// Kontrol: ↑ ↓ pilih lantai, 1-5 pakai skill, Esc keluar.
// Performa: Shadow digambar tanpa filter SVG (dulu feDisplacementMap + drop-shadow bikin bergetar);
// gerak melayang dipasang di pembungkus yang jadi layer GPU, jadi gambarnya tidak dirender ulang tiap frame.
import { useEffect, useMemo, useRef, useState } from "react";
import { useX } from "../lib/useLang";
import { playSfx } from "../lib/sfx";

const BLOCKS = [
  { name: "THEBEL", floor: 5, ord: "1st", c: "#1aff66", d: "#062615", t1: "#0d3a22", t2: "#8ff0b8", id: "Taman yang terlupakan", en: "The forgotten garden" },
  { name: "ARQA", floor: 28, ord: "2nd", c: "#b77bff", d: "#160a2a", t1: "#25113f", t2: "#d6bfff", id: "Taman wajah-wajah", en: "Garden of visages" },
  { name: "YABBASHAH", floor: 77, ord: "3rd", c: "#3fe0ff", d: "#031c26", t1: "#0a2f40", t2: "#a6ecff", id: "Lorong masa depan", en: "Halls of the future" },
  { name: "TZIAH", floor: 125, ord: "4th", c: "#ffcc33", d: "#211703", t1: "#3a2806", t2: "#ffe7a1", id: "Istana emas", en: "The gilded palace" },
  { name: "HARABAH", floor: 180, ord: "5th", c: "#ff3b6b", d: "#25040f", t1: "#4a0a1e", t2: "#ffd23f", id: "Panggung neon", en: "The neon stage" },
  { name: "ADAMAH", floor: 236, ord: "6th", c: "#e9f0f7", d: "#171b22", t1: "#353d4a", t2: "#f1f5f9", id: "Taman putih", en: "The white garden" },
];

// skill pemain (nama mantra klasik Megami Tensei) -> elemen
const SKILLS = [
  { k: "sla", key: "1", name: "Attack", el: { id: "Tebas", en: "Slash" } },
  { k: "fir", key: "2", name: "Agi", el: { id: "Api", en: "Fire" } },
  { k: "ice", key: "3", name: "Bufu", el: { id: "Es", en: "Ice" } },
  { k: "ele", key: "4", name: "Zio", el: { id: "Listrik", en: "Elec" } },
  { k: "win", key: "5", name: "Garu", el: { id: "Angin", en: "Wind" } },
];

// Shadow karangan sendiri, bertema hidup developer. a = afinitas per elemen: wk / rs / nu / -
const SHADOWS = [
  { id: "Bug Merayap", en: "Crawling Bug", arc: "Magician", a: { sla: "rs", fir: "wk", ice: "-", ele: "-", win: "-" }, fid: "Muncul tiap kali kamu bilang \"tinggal dikit lagi\".", fen: "Shows up every time you say \"almost done\"." },
  { id: "Merge Conflict", en: "Merge Conflict", arc: "Lovers", a: { sla: "-", fir: "-", ice: "nu", ele: "wk", win: "-" }, fid: "Dua cabang, satu baris, nol kesepakatan.", fen: "Two branches, one line, zero agreement." },
  { id: "Loop Abadi", en: "Infinite Loop", arc: "Fortune", a: { sla: "-", fir: "rs", ice: "wk", ele: "-", win: "rs" }, fid: "Berputar terus sampai kipas laptop menjerit.", fen: "Spins until the laptop fan screams." },
  { id: "Scope Creep", en: "Scope Creep", arc: "Hierophant", a: { sla: "-", fir: "-", ice: "rs", ele: "nu", win: "wk" }, fid: "\"Sekalian tambahin fitur kecil ini ya.\"", fen: "\"Could you also add this tiny feature?\"" },
  { id: "Anjing Deadline", en: "Deadline Hound", arc: "Death", a: { sla: "wk", fir: "nu", ice: "-", ele: "rs", win: "-" }, fid: "Makin dekat makin cepat larinya.", fen: "Runs faster the closer it gets." },
  { id: "Hotfix Jumat Sore", en: "Friday Hotfix", arc: "Tower", a: { sla: "rs", fir: "-", ice: "-", ele: "-", win: "wk" }, fid: "Lahir dari kalimat \"deploy dulu, cek nanti\".", fen: "Born from \"ship it now, check later\"." },
];
const AFF = { wk: "Wk", rs: "Rs", nu: "Nu", "-": "—" };

// ramalan Shuffle Time
const FORTUNES = [
  { arc: "Star", id: "Kode hari ini jalan di percobaan pertama.", en: "Your code runs on the first try today." },
  { arc: "Sun", id: "Semua test lulus. Jangan curiga, nikmati saja.", en: "All tests pass. Don't question it, enjoy it." },
  { arc: "Moon", id: "Bug yang hilang sendiri akan kembali. Simpan log-nya.", en: "Bugs that vanish on their own come back. Keep the logs." },
  { arc: "Chariot", id: "Commit kecil, sering, dan beri pesan yang jelas.", en: "Commit small, often, with clear messages." },
  { arc: "Hermit", id: "Jawabannya ada di dokumentasi. Bab yang kamu lewati.", en: "The answer is in the docs. The chapter you skipped." },
  { arc: "Strength", id: "Istirahat 10 menit menyelesaikan bug 2 jam.", en: "A 10-minute break fixes a 2-hour bug." },
  { arc: "Lovers", id: "Rubber duck-mu sudah lama menunggu diajak ngobrol.", en: "Your rubber duck has been waiting to talk." },
  { arc: "Fool", id: "Mulai lagi dari nol kadang jalan tercepat.", en: "Starting over is sometimes the fastest road." },
];

// tubuh Shadow: gumpalan organik dibuat sekali dari seed (tanpa filter SVG)
function blobPath(seed, cx = 120, cy = 106, rx = 76, ry = 80, n = 14) {
  let s = seed * 9301 + 49297;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const k = 0.88 + r() * 0.24;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
  const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const f = (v) => v.toFixed(1);
  let d = "";
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n];
    const mm = m(p, q);
    d += i === 0 ? `M${f(m(pts[n - 1], p)[0])} ${f(m(pts[n - 1], p)[1])}Q${f(p[0])} ${f(p[1])} ${f(mm[0])} ${f(mm[1])}` : `Q${f(p[0])} ${f(p[1])} ${f(mm[0])} ${f(mm[1])}`;
  });
  return d + "Z";
}

// Shadow orisinal: tubuh hitam, sulur, topeng pucat bernomor. Dipakai juga di DarkHome (props sama).
export function Shadow({ c, n, seed }) {
  const d = useMemo(() => blobPath(seed), [seed]);
  const gid = `tq-g-${seed}`;
  return (
    <svg className="tq-shadow" viewBox="0 0 240 260" aria-hidden="true">
      <defs>
        <radialGradient id={gid} cx="50%" cy="42%" r="62%">
          <stop offset="0" stopColor="#16221c" />
          <stop offset="1" stopColor="#020403" />
        </radialGradient>
      </defs>
      <g className="tq-tendrils" stroke="#030605" strokeWidth="9" strokeLinecap="round" fill="none">
        <path d="M80 170 C 60 200 40 205 30 230" />
        <path d="M100 178 C 95 210 80 225 82 250" />
        <path d="M140 178 C 148 210 165 222 160 250" />
        <path d="M162 168 C 185 195 205 200 214 228" />
        <path d="M70 120 C 40 110 25 90 10 96" />
        <path d="M170 118 C 200 108 215 88 232 94" />
      </g>
      <path d={d} fill={`url(#${gid})`} />
      <path d={d} fill="none" stroke={c} strokeOpacity=".6" strokeWidth="2.5" />
      <g className="tq-mask">
        <path d="M120 50 C 152 50 166 76 163 104 C 160 132 140 158 120 166 C 100 158 80 132 77 104 C 74 76 88 50 120 50Z" fill="#e9efeb" />
        <path d="M120 50 V 166" stroke="#0b1210" strokeWidth="1.6" opacity=".28" />
        <path d="M100 56 C 96 90 98 130 108 160 M140 56 C 144 90 142 130 132 160" stroke={c} strokeWidth="2.5" fill="none" opacity=".75" />
        <path d="M88 98 C 96 88 108 88 114 100 C 106 106 96 106 88 98Z" fill="#020403" />
        <path d="M126 100 C 132 88 144 88 152 98 C 144 106 134 106 126 100Z" fill="#020403" />
        <circle cx="102" cy="98" r="2.8" fill={c} className="tq-eye" />
        <circle cx="138" cy="98" r="2.8" fill={c} className="tq-eye" />
        <path d="M99 108 L 97 126 M141 108 L 143 126" stroke="#020403" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M112 142 H128" stroke="#020403" strokeWidth="2.4" strokeLinecap="round" />
        <text x="120" y="76" textAnchor="middle" className="tq-mask-n">
          {n}
        </text>
      </g>
    </svg>
  );
}

const MAXHP = 100;
const pick3 = (seed) => {
  const a = FORTUNES.map((f, i) => [((i + 3) * 7919 * (seed + 1)) % 97, f]);
  return a.sort((p, q) => p[0] - q[0]).slice(0, 3).map((p) => p[1]);
};

export default function TartarusMode({ onExit }) {
  const x = useX();
  const [sel, setSel] = useState(0);
  const [hp, setHp] = useState(() => BLOCKS.map(() => MAXHP));
  const [known, setKnown] = useState(() => BLOCKS.map(() => ({})));
  const [cleared, setCleared] = useState(() => new Set());
  const [phase, setPhase] = useState("battle"); // battle | shuffle | done
  const [card, setCard] = useState(-1);
  const [fx, setFx] = useState(null); // { id, txt, kind, dmg }
  const [tick, setTick] = useState(0);
  const [kills, setKills] = useState(0);
  const busy = useRef(false);

  const b = BLOCKS[sel];
  const sh = SHADOWS[sel];
  const cards = useMemo(() => pick3(sel + kills), [sel, kills]);

  useEffect(() => {
    try {
      setKills(Number(localStorage.getItem("vea:tq-kills")) || 0);
    } catch {}
  }, []);

  const goFloor = (i) => {
    const n = (i + BLOCKS.length) % BLOCKS.length;
    if (n === sel) return;
    playSfx("move");
    setSel(n);
    setTick((t) => t + 1);
    setFx(null);
    setCard(-1);
    setPhase(cleared.has(n) ? "done" : "battle");
  };

  const use = (s) => {
    if (phase !== "battle" || busy.current || hp[sel] <= 0) return;
    busy.current = true;
    setTimeout(() => (busy.current = false), 420);
    const aff = sh.a[s.k];
    const base = 16 + ((tick * 7 + s.k.length * 5 + hp[sel]) % 9);
    const dmg = aff === "wk" ? base * 2 + 14 : aff === "rs" ? Math.round(base / 3) : aff === "nu" ? 0 : base;
    const txt = aff === "wk" ? "WEAK!" : aff === "rs" ? "RESIST" : aff === "nu" ? "BLOCK" : "";
    playSfx(aff === "nu" ? "move" : "hit");
    setKnown((k) => k.map((o, i) => (i === sel ? { ...o, [s.k]: true } : o)));
    const left = Math.max(0, hp[sel] - dmg);
    setHp((h) => h.map((v, i) => (i === sel ? left : v)));
    setFx({ id: Date.now(), txt, kind: aff, dmg, more: aff === "wk" && left > 0 });
    if (left <= 0) {
      setTimeout(() => {
        playSfx("open");
        setPhase("shuffle");
        setCard(-1);
        setCleared((c) => new Set(c).add(sel));
        setKills((k) => {
          const n = k + 1;
          try {
            localStorage.setItem("vea:tq-kills", String(n));
          } catch {}
          return n;
        });
      }, 700);
    }
  };

  const reroll = () => {
    playSfx("move");
    setHp((h) => h.map((v, i) => (i === sel ? MAXHP : v)));
    setCleared((c) => {
      const n = new Set(c);
      n.delete(sel);
      return n;
    });
    setFx(null);
    setCard(-1);
    setPhase("battle");
    setTick((t) => t + 1);
  };

  useEffect(() => {
    const k = (e) => {
      if (document.querySelector(".clk-ov") || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        goFloor(sel + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        goFloor(sel - 1);
      } else if (e.key === "Escape") {
        e.preventDefault();
        onExit();
      } else {
        const s = SKILLS.find((q) => q.key === e.key);
        if (s) use(s);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const style = { "--bc": b.c, "--bd": b.d, "--t1": b.t1, "--t2": b.t2 };
  const hpNow = hp[sel];
  const dead = hpNow <= 0;

  return (
    <div className="tq" style={style} role="region" aria-label={x("Tartarus: lawan Shadow di tiap lantai", "Tartarus: fight a Shadow on every floor")}>
      <div className="tq-bg" aria-hidden="true">
        <div className="tq-floor" key={`f${sel}`}>
          <i />
        </div>
        <i className="tq-fog" />
        <span className="tq-vname">{b.name}</span>
      </div>

      <button type="button" className="tq-exit" onClick={onExit}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
        {x("Keluar Tartarus", "Leave Tartarus")} <kbd>Esc</kbd>
      </button>

      {/* SELECT TERMINAL */}
      <nav className="tq-term" aria-label="Select terminal">
        <p className="tq-term-h">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2l4 6h-3v4h-2V8H8z M5 14h14v3H5z M7 19h10v3H7z" />
          </svg>
          SELECT TERMINAL
        </p>
        <small className="tq-term-q">{x("Mau naik ke lantai berapa?", "Where do you want to go?")}</small>
        <ol className="tq-list">
          {BLOCKS.map((f, i) => (
            <li key={f.name}>
              <button type="button" className={`tq-row ${i === sel ? "is-on" : ""}`} onClick={() => goFloor(i)} aria-current={i === sel ? "true" : undefined} style={{ "--rc": f.c }}>
                <b>
                  {f.floor}
                  <i>F</i>
                </b>
                <span>{f.name}</span>
                {cleared.has(i) && (
                  <svg viewBox="0 0 24 24" className="tq-chk" aria-label={x("Shadow dikalahkan", "Shadow defeated")}>
                    <path d="M5 12l4 4 10-10" />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ol>
        <p className="tq-keys" aria-hidden="true">
          <kbd>↑</kbd>
          <kbd>↓</kbd> {x("pilih lantai", "choose floor")} · {x("Shadow dikalahkan", "Shadows defeated")}: <b>{kills}</b>
        </p>
      </nav>

      {/* blok + Shadow */}
      <section className="tq-stage" key={`s${sel}`}>
        <p className="tq-block">
          <b>{b.ord.replace(/\D/g, "")}</b>
          <sup>{b.ord.replace(/\d/g, "")}</sup>
          <span>
            Block
            <small>{x(b.id, b.en)}</small>
          </span>
        </p>
        <div className={`tq-arena ${phase === "shuffle" ? "is-hidden" : ""}`} aria-hidden="true">
          <svg className="tq-circle" viewBox="0 0 400 140">
            <ellipse cx="200" cy="70" rx="190" ry="60" />
            <ellipse cx="200" cy="70" rx="150" ry="46" className="is-in" />
            {Array.from({ length: 16 }, (_, i) => {
              const a = (i / 16) * Math.PI * 2;
              return <circle key={i} cx={200 + Math.cos(a) * 170} cy={70 + Math.sin(a) * 53} r="5" />;
            })}
          </svg>
          {phase !== "shuffle" && !(phase === "done" && dead) && (
            <div className={`tq-body ${dead ? "is-dead" : ""}`} key={`b${tick}`}>
              <div className={`tq-bob ${fx && !dead ? "is-hit" : ""}`} key={fx?.id ?? "idle"}>
                <Shadow c={b.c} n={String(b.floor)} seed={sel * 7 + 3} />
              </div>
            </div>
          )}
          {fx && phase === "battle" && (
            <p className={`tq-pop is-${fx.kind}`} key={`p${fx.id}`}>
              {fx.txt && <b>{fx.txt}</b>}
              <span>{fx.dmg}</span>
              {fx.more && <em>1 MORE!</em>}
            </p>
          )}
          {phase === "done" && (
            <p className="tq-clear">
              <b>FLOOR CLEAR</b>
              <button type="button" className="tq-btn is-line" onClick={reroll}>
                {x("Panggil Shadow lagi", "Summon it again")}
              </button>
            </p>
          )}
        </div>

        {/* Shuffle Time: pilih 1 dari 3 kartu */}
        {phase === "shuffle" && (
          <div className="tq-shuffle">
            <p className="tq-shuffle-h">Shuffle Time</p>
            <div className="tq-cards">
              {cards.map((f, i) => (
                <button
                  key={f.arc}
                  type="button"
                  className={`tq-card ${card === i ? "is-on" : ""} ${card >= 0 && card !== i ? "is-off" : ""}`}
                  onClick={() => {
                    if (card >= 0) return;
                    playSfx("click");
                    setCard(i);
                  }}
                  aria-label={card === i ? x(f.id, f.en) : x("Kartu tertutup", "Face-down card")}
                >
                  <span className="tq-card-in">
                    <span className="tq-card-back" />
                    <span className="tq-card-front">
                      <em>{f.arc}</em>
                      <small>{x(f.id, f.en)}</small>
                    </span>
                  </span>
                </button>
              ))}
            </div>
            {card >= 0 ? (
              <button type="button" className="tq-btn is-fill" onClick={() => (setPhase("done"), goFloor(sel + 1))}>
                {x("Naik ke lantai berikutnya", "Climb to the next floor")}
              </button>
            ) : (
              <small className="tq-shuffle-q">{x("Pilih satu kartu", "Pick a card")}</small>
            )}
          </div>
        )}

        <p className="tq-floorpill">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10 2h4v4h2v5h-2v11h-4V11H8V6h2z" />
          </svg>
          {b.name.charAt(0) + b.name.slice(1).toLowerCase()} {b.floor}F
        </p>
      </section>

      {/* ANALYSIS */}
      <article className="tq-ana" key={`a${sel}`}>
        <header className="tq-ana-h">
          <span>ANALYSIS</span>
          <em>{b.floor}F</em>
        </header>
        <h2 className="tq-ana-name">{x(sh.id, sh.en)}</h2>
        <dl className="tq-ana-meta">
          <div>
            <dt>Arcana</dt>
            <dd>{sh.arc}</dd>
          </div>
          <div>
            <dt>HP</dt>
            <dd className="tq-hp">
              <span className="tq-hp-bar" aria-hidden="true">
                <i style={{ transform: `scaleX(${hpNow / MAXHP})` }} />
              </span>
              <b>
                {hpNow}/{MAXHP}
              </b>
            </dd>
          </div>
        </dl>
        <p className="tq-ana-lbl">{x("Afinitas", "Affinities")}</p>
        <table className="tq-aff-t">
          <thead>
            <tr>
              {SKILLS.map((s) => (
                <th key={s.k} scope="col">
                  {x(s.el.id, s.el.en)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {SKILLS.map((s) => {
                const v = known[sel][s.k] ? sh.a[s.k] : null;
                return (
                  <td key={s.k} className={v ? `is-${v === "-" ? "n" : v}` : "is-q"}>
                    {v ? AFF[v] : "?"}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
        <p className="tq-ana-info">
          <span>Info</span>
          {x(sh.fid, sh.fen)}
        </p>
        <div className="tq-skills" role="group" aria-label={x("Skill", "Skills")}>
          {SKILLS.map((s) => (
            <button key={s.k} type="button" className={`tq-skill is-${s.k}`} onClick={() => use(s)} disabled={phase !== "battle"}>
              <kbd>{s.key}</kbd>
              <b>{s.name}</b>
              <small>{x(s.el.id, s.el.en)}</small>
            </button>
          ))}
        </div>
        <p className="tq-hint">{x("Cari kelemahannya: serangan yang \"WEAK!\" memberi damage besar.", "Find its weakness: \"WEAK!\" hits deal big damage.")}</p>
      </article>
    </div>
  );
}
