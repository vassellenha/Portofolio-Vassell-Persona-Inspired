"use client";
// Shuffle Time: minigame kartu yang mengikuti alur Shuffle Time P3R (rujukan gameplay; kartu & ikon digambar sendiri).
// Alur: kartu dibuka sebentar -> ditutup -> dikocok -> pilih N kartu ("Draw N") -> tiap kartu membuka hadiah
// berupa info tentang Vassell. Kartu yang terkumpul masuk baris "Arcana Burst"; 4 jenis berbeda = ARCANA BURST!
import { useCallback, useEffect, useRef, useState } from "react";
import ArcanaCard from "../ArcanaCard";
import { playSfx } from "../../lib/sfx";
import { useX } from "../../lib/useLang";
import { prefersReduced } from "../../lib/prefs";

const SUITS = {
  cups: { id: "Cawan", en: "Cups", tag: ["Hati", "Heart"] },
  swords: { id: "Pedang", en: "Swords", tag: ["Skill", "Skill"] },
  wands: { id: "Tongkat", en: "Wands", tag: ["Proyek", "Project"] },
  coins: { id: "Koin", en: "Coins", tag: ["Pencapaian", "Achievement"] },
  major: { id: "Arcana", en: "Arcana", tag: ["Arcana", "Arcana"] },
};
const REWARD = {
  cups: [
    ["Suka bikin antarmuka yang bergerak dan terasa hidup.", "Loves building interfaces that move and feel alive."],
    ["Pernah memimpin tim fotografi acara Ramadhan Berbagi kampus.", "Led the photography team for a campus Ramadhan charity event."],
    ["Lebih suka belajar sambil langsung membangun sesuatu.", "Prefers learning by building something right away."],
  ],
  swords: [
    ["Next.js + React untuk frontend yang cepat.", "Next.js + React for fast frontends."],
    ["Laravel + SQL untuk sistem back office.", "Laravel + SQL for back-office systems."],
    ["Analisis sistem dan proses bisnis (SAP ERP).", "Systems and business-process analysis (SAP ERP)."],
  ],
  wands: [
    ["AMANIN: platform anti-scam berbasis AI.", "AMANIN: an AI anti-scam platform.", "/projek/vea-02"],
    ["Brread: toko online + back office dengan sandwich builder 3D.", "Brread: online store + back office with a 3D sandwich builder.", "/projek/vea-04"],
    ["Helpdesk TI internal untuk PT Adhi Karya.", "Internal IT helpdesk for PT Adhi Karya.", "/projek/vea-01"],
  ],
  coins: [
    ["Juara 1 Business Model Canvas, USK Pharmacy Fair 2026.", "1st Place, Business Model Canvas, USK Pharmacy Fair 2026."],
    ["Juara 2 Business Proposal Competition, RISE 2026.", "2nd Place, Business Proposal Competition, RISE 2026."],
    ["Predikat Baik Sekali sebagai asisten praktikum SAP.", "Rated Very Good as an SAP lab assistant."],
  ],
  major: [["Social Link kamu dengan Vassell naik satu rank!", "Your Social Link with Vassell ranks up!"]],
};
const GLYPH = {
  cups: <path d="M14 10h20c0 9-4 15-10 15S14 19 14 10zm10 15v8m-6 3h12" />,
  swords: <path d="M24 6v26m-6-6h12M24 32l-3 6h6z M21 9l3-3 3 3" />,
  wands: <path d="M16 38L32 10m-2 0l4 2-2 4M18 30l-4-1M20 24l-3-3" />,
  coins: <><circle cx="24" cy="22" r="12" /><circle cx="24" cy="22" r="5" /></>,
};
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const ARCANAS = [["Magician", "I"], ["Priestess", "II"], ["Emperor", "IV"], ["Hierophant", "V"], ["Chariot", "VII"]];

function deal() {
  const kinds = ["cups", "swords", "wands", "coins"];
  const cards = [];
  for (let i = 0; i < 4; i++) {
    const k = kinds[Math.floor(Math.random() * 4)];
    cards.push({ k, n: 1 + Math.floor(Math.random() * 10), r: Math.floor(Math.random() * REWARD[k].length) });
  }
  const [a, no] = ARCANAS[Math.floor(Math.random() * ARCANAS.length)];
  cards.splice(Math.floor(Math.random() * 5), 0, { k: "major", a, no, r: 0 });
  return cards.map((c, i) => ({ ...c, id: `${Date.now()}-${i}` }));
}

function Face({ c }) {
  if (c.k === "major") return <ArcanaCard arcana={c.a} no={c.no} className="st-major" />;
  return (
    <span className={`st-face is-${c.k}`}>
      <b className="st-n">{c.n}</b>
      <svg viewBox="0 0 48 44" aria-hidden="true">{GLYPH[c.k]}</svg>
      <b className="st-n is-b">{c.n}</b>
    </span>
  );
}

export default function ShuffleTime() {
  const x = useX();
  const [cards, setCards] = useState(deal);
  const [order, setOrder] = useState([0, 1, 2, 3, 4]); // posisi tampil tiap kartu
  const [phase, setPhase] = useState("show"); // show | hide | shuffle | pick | done
  const [draw, setDraw] = useState(2);
  const [picked, setPicked] = useState([]); // indeks kartu yang sudah dibuka
  const [reveal, setReveal] = useState(null); // kartu yang sedang ditampilkan hadiahnya
  const [burst, setBurst] = useState([]); // jenis yang terkumpul lintas ronde
  const [bursted, setBursted] = useState(false);
  const timers = useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const start = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setCards(deal());
    setOrder([0, 1, 2, 3, 4]);
    setPicked([]);
    setReveal(null);
    setDraw(1 + Math.floor(Math.random() * 2));
    setPhase("show");
    playSfx("open");
    const fast = prefersReduced();
    later(() => { setPhase("hide"); playSfx("flip"); }, fast ? 600 : 1500);
    later(() => setPhase("shuffle"), fast ? 800 : 2000);
    const steps = fast ? 1 : 7;
    for (let s = 0; s < steps; s++) {
      later(() => {
        setOrder((o) => {
          const a = [...o];
          const i = Math.floor(Math.random() * 5);
          let j = Math.floor(Math.random() * 5);
          if (j === i) j = (j + 2) % 5;
          [a[i], a[j]] = [a[j], a[i]];
          return a;
        });
        playSfx("move");
      }, (fast ? 900 : 2200) + s * 260);
    }
    later(() => setPhase("pick"), (fast ? 1000 : 2200) + steps * 260 + 150);
  }, []);
  useEffect(() => { start(); }, [start]);

  const pick = (i) => {
    if (phase !== "pick" || picked.includes(i) || picked.length >= draw) return;
    const c = cards[i];
    playSfx(c.k === "major" ? "rankup" : "perfect");
    const np = [...picked, i];
    setPicked(np);
    setReveal(c);
    const nb = burst.includes(c.k) ? burst : [...burst, c.k];
    setBurst(nb);
    if (!bursted && ["cups", "swords", "wands", "coins"].every((k) => nb.includes(k))) {
      setBursted(true);
      later(() => playSfx("secret"), 500);
    }
    if (np.length >= draw) later(() => setPhase("done"), 400);
  };

  const left = Math.max(0, draw - picked.length);
  const rw = reveal ? REWARD[reveal.k][reveal.r] : null;
  return (
    <div className={`st is-${phase}`}>
      <div className="st-head">
        <p className="st-title">SHUFFLE TIME</p>
        <p className="st-draw" aria-live="polite">
          <small>Draw</small>
          <b>{phase === "pick" ? left : draw}</b>
        </p>
      </div>

      <ul className="st-table" aria-label={x("Kartu", "Cards")}>
        {cards.map((c, i) => {
          const pos = order.indexOf(i);
          const up = phase === "show" || picked.includes(i);
          return (
            <li key={c.id} className="st-slot" style={{ "--pos": pos }}>
              <button
                type="button"
                className={`st-card ${up ? "is-up" : ""} ${picked.includes(i) ? "is-picked" : ""}`}
                onClick={() => pick(i)}
                disabled={phase !== "pick" || picked.includes(i) || left === 0}
                aria-label={up ? `${x(SUITS[c.k].id, SUITS[c.k].en)} ${c.n ?? c.no ?? ""}` : x(`Kartu tertutup ${pos + 1}`, `Face-down card ${pos + 1}`)}
              >
                <span className="st-inner">
                  <span className="st-front"><Face c={c} /></span>
                  <span className="st-back" aria-hidden="true"><i /></span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="st-result" aria-live="polite">
        {reveal ? (
          <>
            <p className="st-big">{reveal.k === "major" ? "ARCANA" : x(SUITS[reveal.k].id, SUITS[reveal.k].en).toUpperCase()}</p>
            <p className="st-tag">{reveal.k === "major" ? reveal.a : `${x(SUITS[reveal.k].tag[0], SUITS[reveal.k].tag[1])} · ${ROMAN[reveal.n] ?? reveal.n}`}</p>
            <p className="st-txt">
              {x(rw[0], rw[1])}
              {rw[2] && (
                <a href={rw[2]} data-nav="tide" data-title={rw[0].split(":")[0]} className="st-link">
                  {x("Lihat proyek", "View project")} ↗
                </a>
              )}
            </p>
          </>
        ) : (
          <p className="st-hint">
            {phase === "pick" ? x("Pilih kartu!", "Pick a card!") : phase === "shuffle" ? x("Mengocok…", "Shuffling…") : x("Ingat posisi kartu Arcana…", "Remember where the Arcana card is…")}
          </p>
        )}
      </div>

      <div className="st-foot">
        <div className="st-burst" aria-label="Arcana Burst">
          <small>ARCANA BURST</small>
          <span>
            {["cups", "swords", "wands", "coins"].map((k) => (
              <i key={k} className={burst.includes(k) ? "on" : ""} title={x(SUITS[k].id, SUITS[k].en)}>
                <svg viewBox="0 0 48 44" aria-hidden="true">{GLYPH[k]}</svg>
              </i>
            ))}
          </span>
        </div>
        {bursted && <p className="st-bursted">ARCANA BURST! {x("Semua jenis kartu terkumpul.", "Every suit collected.")}</p>}
        <button type="button" className="st-again" onClick={start} disabled={phase === "shuffle" || phase === "show" || phase === "hide"}>
          {x("Kocok Lagi", "Shuffle Again")}
        </button>
      </div>
    </div>
  );
}
