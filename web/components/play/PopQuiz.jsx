"use client";
// Kuis Kelas: aspek khas P3R yang lain, yaitu pertanyaan mendadak di kelas yang menaikkan stat Akademik.
// Pertanyaan & tampilan dibuat sendiri (topik web development), alurnya: kotak dialog -> pilih jawaban ->
// "Akademik naik!" + bar stat bertambah. Bisa dengan mouse atau panah + Enter.
import { useEffect, useState } from "react";
import { playSfx } from "../../lib/sfx";
import { useX } from "../../lib/useLang";

const Q = [
  { q: ["Status HTTP mana yang berarti halaman tidak ditemukan?", "Which HTTP status means the page was not found?"], a: ["200", "301", "404", "500"], c: 2 },
  { q: ["Di React, hook apa yang dipakai untuk menyimpan state?", "In React, which hook stores state?"], a: ["useState", "useMemo", "useRef", "useId"], c: 0 },
  { q: ["Perintah Git untuk mengirim commit ke remote?", "Which Git command sends commits to the remote?"], a: ["git pull", "git push", "git fetch", "git clone"], c: 1 },
  { q: ["Properti CSS untuk membuat tata letak grid?", "Which CSS property creates a grid layout?"], a: ["float: grid", "display: grid", "position: grid", "layout: grid"], c: 1 },
  { q: ["SQL untuk mengambil data dari tabel memakai…", "To read rows from a table, SQL uses…"], a: ["INSERT", "UPDATE", "SELECT", "DROP"], c: 2 },
  { q: ["Laravel ditulis dengan bahasa apa?", "Laravel is written in which language?"], a: ["Python", "PHP", "Ruby", "Go"], c: 1 },
  { q: ["Singkatan dari API adalah…", "API stands for…"], a: ["Application Programming Interface", "Advanced Page Index", "Automatic Program Install", "App Protocol Internet"], c: 0 },
];
const RANKS = [["Biasa", "Average"], ["Lumayan", "Above Average"], ["Terpelajar", "Learned"], ["Cendekia", "Scholarly"], ["Jenius", "Genius"]];

export default function PopQuiz() {
  const x = useX();
  const [order] = useState(() => [...Q.keys()].sort(() => Math.random() - 0.5));
  const [n, setN] = useState(0);
  const [sel, setSel] = useState(0);
  const [ans, setAns] = useState(null); // indeks jawaban yang dipilih
  const [pts, setPts] = useState(0);
  const q = Q[order[n % order.length]];
  const right = ans !== null && ans === q.c;
  const rank = RANKS[Math.min(RANKS.length - 1, Math.floor(pts / 2))];

  const choose = (i) => {
    if (ans !== null) return;
    setAns(i);
    if (i === q.c) {
      setPts((p) => p + 1);
      playSfx("rankup");
    } else playSfx("miss");
  };
  const next = () => {
    setN((v) => v + 1);
    setAns(null);
    setSel(0);
    playSfx("flip");
  };
  useEffect(() => {
    const k = (e) => {
      if (!document.querySelector(".pq2")?.matches(":hover, :focus-within")) return;
      if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => (s + 1) % 4); playSfx("move"); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => (s + 3) % 4); playSfx("move"); }
      else if (e.key === "Enter") { e.preventDefault(); ans === null ? choose(sel) : next(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  return (
    <div className="pq2" tabIndex={-1}>
      <div className="pq2-head">
        <p className="pq2-title">{x("KUIS KELAS", "POP QUIZ")}</p>
        <div className="pq2-stat">
          <small>{x("Akademik", "Academics")}</small>
          <b>{x(rank[0], rank[1])}</b>
          <span className="pq2-bar"><i style={{ width: `${pts >= (RANKS.length - 1) * 2 ? 100 : ((pts % 2) / 2) * 100}%` }} /></span>
        </div>
      </div>
      <div className="pq2-box">
        <span className="pq2-who">{x("Dosen", "Lecturer")}</span>
        <p key={n} className="pq2-q">{x(q.q[0], q.q[1])}</p>
      </div>
      <ul className="pq2-list" role="listbox" aria-label={x("Pilihan jawaban", "Answer choices")}>
        {q.a.map((a, i) => (
          <li key={a}>
            <button
              type="button"
              role="option"
              aria-selected={sel === i}
              className={`pq2-opt ${sel === i && ans === null ? "on" : ""} ${ans !== null && i === q.c ? "is-right" : ""} ${ans === i && i !== q.c ? "is-wrong" : ""}`}
              onMouseEnter={() => ans === null && sel !== i && (setSel(i), playSfx("move"))}
              onClick={() => choose(i)}
            >
              <span className="pq2-cur" aria-hidden="true">▶</span>
              {a}
            </button>
          </li>
        ))}
      </ul>
      <div className="pq2-foot" aria-live="polite">
        {ans !== null && (
          <>
            <p className={`pq2-res ${right ? "is-up" : ""}`}>
              {right ? x("Benar! Akademik naik!", "Correct! Academics up!") : x(`Kurang tepat. Jawabannya: ${q.a[q.c]}`, `Not quite. The answer: ${q.a[q.c]}`)}
            </p>
            <button type="button" className="pq2-next" onClick={next}>
              {x("Pertanyaan berikutnya", "Next question")} <kbd>Enter</kbd>
            </button>
          </>
        )}
        <p className="pq2-score">{x(`Benar: ${pts}`, `Correct: ${pts}`)}</p>
      </div>
    </div>
  );
}
