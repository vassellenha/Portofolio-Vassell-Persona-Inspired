"use client";
// Referensi sebagai Social Link ala Persona 3 Reload:
//   LIST  -> baris miring bertingkat (nomor arcana, nama arcana, peran, RANK / MAX)
//   detail-> layar "SOCIAL LINK": judul, L1/R1, strip peran, kartu header putih (ARCANA, RANK, 10 bintang),
//            testimoni sebagai catatan, kartu arcana dipegang sketsa protagonis, panel foto, bar nama
//   RANK UP! -> diputar saat pertama kali membuka seseorang di kunjungan ini. Urutan & waktunya diambil dari
//            gameplay P3R (~5.5 detik): layar meredup biru, kartu jatuh berputar, pecahan biru, bintang,
//            "RANK UP!" menghentak, lalu angka rank + arcana. Klik / Esc = lewati. Reduced Motion = tanpa animasi.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ArcanaCard from "./ArcanaCard";
import T from "./T";
import { useX } from "../lib/useLang";
import { playSfx } from "../lib/sfx";
import { prefersReduced } from "../lib/prefs";

const SEEN = "vea:sl-seen";
const MAXR = 10;
const seen = () => {
  try {
    return JSON.parse(sessionStorage.getItem(SEEN) || "[]");
  } catch {
    return [];
  }
};
const markSeen = (i) => {
  try {
    sessionStorage.setItem(SEEN, JSON.stringify([...new Set([...seen(), i])]));
  } catch {}
};

/* ---------------- RANK UP! (overlay layar penuh) ---------------- */
// pecahan biru [x, y, w, h, rotasi, nada] di panggung 1280x720
const SHARDS = [[430,520,260,150,-24,""],[600,470,300,190,18,"l"],[820,500,280,170,-12,""],[980,430,260,200,30,"d"],[1120,520,220,180,-20,""],[300,600,240,140,10,"d"],[700,600,340,160,-6,""],[1040,610,300,150,12,"l"],[520,380,140,110,40,"d"],[1180,380,160,140,-34,""],[180,560,180,130,-30,""],[880,360,120,90,22,"d"]];
const STARS = [[40,120,"f",54],[70,300,"f",62],[60,440,"f",50],[130,520,"f",66],[330,640,"f",58],[180,90,"f",44],[290,70,"o",48],[410,110,"o",44],[480,210,"o",46],[540,300,"o",50],[30,210,"f",40],[390,40,"o",34]];
const SPARKS = [[150,150],[120,260],[440,170],[560,250],[250,560],[90,600],[600,430],[350,90]];
const DUST = Array.from({ length: 22 }, (_, i) => [40 + ((i * 97) % 560), 60 + ((i * 173) % 600)]);

function RankUp({ c, onDone }) {
  const x = useX();
  const stage = useRef(null);
  const [k, setK] = useState(1);
  const done = useRef(false);
  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    const fit = () => setK(Math.min(window.innerWidth / 1280, window.innerHeight / 720));
    fit();
    window.addEventListener("resize", fit);
    const key = (e) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        finish();
      }
    };
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("keydown", key, true);
    };
  }, [finish]);

  useEffect(() => {
    const root = stage.current?.parentElement;
    if (!root) return;
    const q = (s) => root.querySelector(s);
    const qa = (s) => root.querySelectorAll(s);
    const E = "cubic-bezier(.2,.8,.2,1)";
    const A = (el, kf, o) => el?.animate(kf, { fill: "both", easing: E, ...o });
    const anims = [];
    const add = (a) => a && anims.push(a);
    playSfx("open");
    // 0.00 layar diredupkan kebiruan
    add(A(q(".ru-tint"), [{ opacity: 0 }, { opacity: 1 }], { duration: 220 }));
    // 0.50 pita biru vertikal + kartu jatuh berputar dari kiri atas
    add(A(q(".ru-vband"), [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { delay: 500, duration: 180 }));
    add(
      A(
        q(".ru-arc"),
        [
          { opacity: 1, transform: "translate(120px,-420px) rotateY(80deg) rotateZ(-40deg) scale(.55)" },
          { opacity: 1, offset: 0.32, transform: "translate(560px,-40px) rotateY(0deg) rotateZ(0deg) scale(.62)" },
          { opacity: 1, offset: 0.55, transform: "translate(470px,60px) rotateZ(12deg) scale(.8)" },
          { opacity: 1, transform: "translate(118px,150px) rotateZ(-24deg) scale(1.2)" },
        ],
        { delay: 500, duration: 560, easing: "cubic-bezier(.3,.7,.25,1)" }
      )
    );
    // 0.80 pita cyan horizontal, 0.95 pecahan biru menyembur dari bawah
    add(A(q(".ru-hband"), [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { delay: 780, duration: 200 }));
    qa(".ru-sh").forEach((d, i) => {
      const r = Number(d.dataset.r);
      add(A(d, [{ opacity: 1, transform: `translateY(160px) rotate(${r * 2}deg) scale(.2)` }, { opacity: 1, transform: `rotate(${r}deg) scale(1)` }], { delay: 930 + i * 22, duration: 300, easing: "cubic-bezier(.2,1.3,.4,1)" }));
    });
    // 1.20 bintang muncul satu per satu, kilau & partikel
    qa(".ru-star").forEach((d, i) => {
      add(A(d, [{ opacity: 0, transform: "scale(0) rotate(-120deg)" }, { opacity: 1, transform: "scale(1.25) rotate(10deg)", offset: 0.7 }, { opacity: 1, transform: "scale(1) rotate(0deg)" }], { delay: 1200 + i * 45, duration: 320 }));
    });
    qa(".ru-spk").forEach((d, i) => add(d.animate([{ opacity: 0, transform: "scale(.2)" }, { opacity: 1, transform: "scale(1.2)" }, { opacity: 0, transform: "scale(.2)" }], { delay: 1300 + i * 170, duration: 900, iterations: 4 })));
    qa(".ru-dust").forEach((d, i) => add(d.animate([{ opacity: 0, transform: "translateY(0)" }, { opacity: 0.9 }, { opacity: 0, transform: "translateY(-60px)" }], { delay: 1200 + i * 80, duration: 2200, iterations: 2 })));
    add(q(".ru-arc .arc")?.animate([{ transform: "translateY(0)" }, { transform: "translateY(-8px)" }, { transform: "translateY(0)" }], { delay: 1100, duration: 2400, iterations: 2, easing: "ease-in-out" }));
    // 1.85 RANK UP! menghentak (bayangan transparan -> solid)
    add(A(q(".ru-ru"), [{ opacity: 0, transform: "scale(1.12)" }, { opacity: 0.45, offset: 0.5, transform: "scale(1.05)" }, { opacity: 1, transform: "scale(1)" }], { delay: 1850, duration: 180 }));
    const t1 = setTimeout(() => playSfx("rankup"), 1850);
    // 3.05 RANK UP! memudar kebiruan, 3.25 angka rank + RANK + arcana + subjudul
    add(q(".ru-ru")?.animate([{ opacity: 1, filter: "none" }, { opacity: 0, filter: "sepia(1) hue-rotate(180deg) saturate(4)" }], { delay: 3050, duration: 220, fill: "forwards", composite: "replace" }));
    [[".ru-num", 0], [".ru-rk", 40], [".ru-an", 40], [".ru-sub", 90]].forEach(([s, d]) => add(A(q(s), [{ opacity: 0, transform: "scale(1.08)" }, { opacity: 0.5, offset: 0.5 }, { opacity: 1, transform: "scale(1)" }], { delay: 3270 + d, duration: 200 })));
    // 5.50 semua hilang serentak, layar biru sebentar lalu selesai
    add(stage.current?.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 5500, duration: 120, fill: "forwards" }));
    add(q(".ru-tint")?.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 5900, duration: 260, fill: "forwards", composite: "replace" }));
    const t2 = setTimeout(finish, 6180);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      anims.forEach((a) => a.cancel());
    };
  }, [finish]);

  const max = c.rank >= MAXR;
  return createPortal(
    <div className="ru" role="dialog" aria-modal="true" aria-label={`Rank up: ${c.arcana} ${max ? "MAX" : c.rank}`} onClick={finish}>
      <i className="ru-tint" />
      <div className="ru-stage" ref={stage} style={{ transform: `translate(-50%,-50%) scale(${k})` }}>
        <i className="ru-vband" />
        <i className="ru-hband" />
        {SHARDS.map(([l, t, w, h, r, c2], i) => (
          <i key={i} className={`ru-sh ${c2}`} data-r={r} style={{ left: l, top: t, width: w, height: h }} />
        ))}
        <span className="ru-arc">
          <ArcanaCard arcana={c.arcana} no={c.arcanaNo} />
        </span>
        {STARS.map(([l, t, kind, s], i) => (
          <span key={i} className={`ru-star ${kind}`} style={{ left: l, top: t, fontSize: s }}>
            ★
          </span>
        ))}
        {SPARKS.map(([l, t], i) => (
          <span key={i} className="ru-spk" style={{ left: l, top: t }}>
            ✦
          </span>
        ))}
        {DUST.map(([l, t], i) => (
          <i key={i} className="ru-dust" style={{ left: l, top: t }} />
        ))}
        <span className="ru-ru">RANK UP!</span>
        <span className="ru-num">{max ? "MAX" : c.rank}</span>
        <span className="ru-rk">RANK</span>
        <span className="ru-an">{c.arcana}</span>
        <span className="ru-sub">{x(c.role, c.en?.role ?? c.role)}</span>
      </div>
      <span className="ru-skip">{x("Klik / Esc untuk lewati", "Click / Esc to skip")}</span>
    </div>,
    document.body
  );
}

/* ---------------- layar Social Link ---------------- */
export default function SocialLink({ confidants = [] }) {
  const list = confidants;
  const x = useX();
  const [view, setView] = useState("list"); // list | detail
  const [cur, setCur] = useState(0);
  const [ru, setRu] = useState(-1);
  const rows = useRef([]);
  const back = useRef(null);

  const open = (i) => {
    setCur(i);
    playSfx("click");
    if (!prefersReduced() && !seen().includes(i)) {
      markSeen(i);
      setRu(i);
    } else setView("detail");
  };
  const toList = () => {
    setView("list");
    playSfx("move");
    requestAnimationFrame(() => rows.current[cur]?.focus({ preventScroll: true }));
  };
  const step = (d) => {
    const n = (cur + d + list.length) % list.length;
    setCur(n);
    playSfx("move");
  };
  useEffect(() => {
    if (view === "detail") back.current?.focus({ preventScroll: true });
  }, [view, cur]);

  const onKey = (e) => {
    if (ru >= 0) return;
    if (view === "list") {
      const i = rows.current.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key === "ArrowDown") (e.preventDefault(), rows.current[(i + 1) % list.length]?.focus());
      else if (e.key === "ArrowUp") (e.preventDefault(), rows.current[(i - 1 + list.length) % list.length]?.focus());
    } else {
      if (e.key === "Escape" || e.key === "Backspace") (e.preventDefault(), toList());
      else if (e.key === "ArrowLeft" || e.key === "q" || e.key === "Q") (e.preventDefault(), step(-1));
      else if (e.key === "ArrowRight" || e.key === "e" || e.key === "E") (e.preventDefault(), step(1));
    }
  };

  if (!list.length) return null;
  const c = list[cur];
  const rankTxt = (r) => (r >= MAXR ? "MAX" : r);

  return (
    <div className={`sl is-${view}`} onKeyDown={onKey}>
      <i className="sl-water" aria-hidden="true" />
      <img className="sl-oc" src="/oc-cut.webp" alt="" aria-hidden="true" draggable={false} loading="lazy" />
      <i className="sl-wedge" aria-hidden="true" />
      <span className="sl-big" aria-hidden="true">
        SOCIAL LINK
      </span>

      {view === "list" ? (
        <div className="sl-list">
          <h3 className="sl-h">LIST</h3>
          <ul>
            {list.map((p, i) => (
              <li key={p.name + i} style={{ "--i": i }}>
                <button
                  ref={(el) => (rows.current[i] = el)}
                  type="button"
                  className={`sl-row${i === cur ? " on" : ""}`}
                  onClick={() => open(i)}
                  onFocus={() => setCur(i)}
                  onMouseEnter={() => i !== cur && (setCur(i), playSfx("move"))}
                  aria-label={`${p.arcana}, ${x(p.role, p.en?.role ?? p.role)}, rank ${rankTxt(p.rank)}`}
                >
                  <span className="sl-no">{p.arcanaNo}</span>
                  <span className="sl-tx">
                    <span className="sl-ar">{p.arcana}</span>
                    <span className="sl-who">
                      <T id={p.role} en={p.en?.role ?? p.role} />
                    </span>
                  </span>
                  <span className="sl-rk">
                    {p.rank >= MAXR ? null : <small>RANK</small>}
                    <b>{rankTxt(p.rank)}</b>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="sl-guide">
            <span>
              <T id="Social Link siapa yang ingin dilihat?" en="Whose S. Link do you want to view?" />
            </span>
            <small>
              <kbd>Enter</kbd> <T k="key.select" /> <kbd>↑↓</kbd>
            </small>
          </p>
        </div>
      ) : (
        <div className="sl-detail" key={cur}>
          <p className="sl-ttl" aria-hidden="true">
            SOCIAL LINK
          </p>
          <div className="sl-head">
            <button type="button" className="sl-nav l" onClick={() => step(-1)} aria-label={x("Sebelumnya", "Previous")}>
              <i>◀</i>L1
            </button>
            <button type="button" className="sl-nav r" onClick={() => step(1)} aria-label={x("Berikutnya", "Next")}>
              R1<i>▶</i>
            </button>
            <p className="sl-strip">
              <T id={c.role} en={c.en?.role ?? c.role} />
            </p>
            <div className="sl-card">
              <span className="sl-tag">ARCANA</span>
              <span className="sl-an">{c.arcana}</span>
              <span className="sl-rkl">RANK</span>
              <span className="sl-rkn">{rankTxt(c.rank)}</span>
              <span className="sl-stars" aria-label={`${Math.min(MAXR, c.rank)} / ${MAXR}`}>
                {Array.from({ length: MAXR }, (_, n) => (
                  <i key={n} className={n < c.rank ? "on" : ""} style={{ "--n": n }}>
                    ★
                  </i>
                ))}
              </span>
            </div>
          </div>
          <blockquote className="sl-diary">
            <T id={c.quote} en={c.en?.quote ?? c.quote} />
          </blockquote>
          <span className="sl-held" aria-hidden="true">
            <i className="sl-lany" />
            <ArcanaCard arcana={c.arcana} no={c.arcanaNo} />
          </span>
          <div className="sl-panels" aria-hidden={!c.photo}>
            {c.photo ? (
              <img className="sl-pn a" src={c.photo} alt={c.name} />
            ) : (
              <>
                <i className="sl-pn a" />
                <i className="sl-pn b" />
                <i className="sl-pn c" />
              </>
            )}
          </div>
          <div className="sl-name">
            <b>{c.name}</b>
            <small>
              <T id={c.role} en={c.en?.role ?? c.role} />
            </small>
          </div>
          <button ref={back} type="button" className="sl-back" onClick={toList}>
            <i>Esc</i>
            <T k="btn.back" />
          </button>
        </div>
      )}

      {ru >= 0 && (
        <RankUp
          c={list[ru]}
          onDone={() => {
            setRu(-1);
            setView("detail");
          }}
        />
      )}
    </div>
  );
}
