"use client";
// Halaman daftar proyek, dibuat dari layar SOCIAL LINK > LIST di menu jeda Persona 3 Reload
// (referensi: video YouTube "Pause Menu - Persona 3 Reload" oleh John Persona, menit 1:25).
// Yang diikuti dari layar aslinya:
//  - judul "LIST" putih miring di kiri atas, daftar baris bertangga (tiap baris sedikit lebih ke kanan)
//  - tiap baris: kotak angka romawi bergaris + nama miring + blok kanan (di game: RANK), lalu pita cyan
//    berisi keterangan di bawahnya (di game: "Classmate", "Student Council")
//  - baris terpilih: atas putih teks hitam, pita keterangan hitam teks putih, potongan merah di ujung kanan
//  - kanan: bidang putih miring dengan tulisan abu raksasa miring curam ("SOCIAL LINK" -> "PROJECTS"),
//    gambar besar di tengah-kanan (di game: karakter memegang kartu -> screenshot proyek terpilih)
//  - prompt panduan kanan bawah ("Whose S. Link do you want to view?") dan kelopak merah melayang
// Pilih dengan hover / fokus / ↑ ↓, Enter atau klik membuka detail. HP: daftar saja, tap langsung membuka.
import { useEffect, useRef, useState } from "react";
import T, { L } from "./T";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const slugify = (h, i) => (h.code ? h.code : `vea-${String(i + 1).padStart(2, "0")}`).toLowerCase();
const split = (s = "") => {
  const i = s.indexOf(":");
  return i > 0 ? [s.slice(0, i).trim(), s.slice(i + 1).trim()] : [s, ""];
};
const PF = { web: "Web App", internal: "Internal", game: "Game" };
function status(h) {
  const id = { Secured: "Selesai", "In Progress": "Berjalan" }[h.status] ?? h.status;
  const en = h.en?.status ?? { Selesai: "Completed", Berjalan: "In Progress" }[id] ?? id;
  return { id, en, done: id === "Selesai" };
}

export default function ProjectList({ heists }) {
  const [sel, setSel] = useState(0);
  const rows = useRef([]);
  const n = heists.length;

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (e.target?.closest?.("input,textarea,select,[contenteditable=true]") || document.querySelector(".menu-ov")) return;
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      setSel((s) => {
        const k = (s + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
        rows.current[k]?.focus();
        return k;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [n]);

  const cur = heists[sel] ?? heists[0];
  const done = heists.filter((h) => status(h).done).length;

  return (
    <section id="projects" className="pl" aria-labelledby="pl-title">
      <div className="pl-bg" aria-hidden="true">
        <span className="pl-water" />
        <span className="pl-wedge" />
        <span className="pl-ghost">PROJECTS</span>
        <span className="pl-petals">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      </div>

      <div className="pl-wrap">
        <div className="pl-left">
          <h1 id="pl-title" className="pl-h">
            LIST
          </h1>
          <p className="pl-count">
            <b>{n}</b> <T id="proyek" en="projects" /> · <b>{done}</b> <T id="selesai" en="completed" /> · <b>{n - done}</b> <T id="berjalan" en="ongoing" />
          </p>
          <ol className="pl-list">
            {heists.map((h, i) => {
              const [name, sub] = split(h.codename);
              const st = status(h);
              const on = i === sel;
              return (
                <li key={h.code ?? i} style={{ "--i": i }}>
                  <a
                    ref={(el) => (rows.current[i] = el)}
                    href={`/projek/${slugify(h, i)}`}
                    data-nav="tide"
                    data-title={h.codename}
                    className={`pl-row ${on ? "is-on" : ""}`}
                    onMouseEnter={() => setSel(i)}
                    onFocus={() => setSel(i)}
                  >
                    <span className="pl-top">
                      <span className="pl-no">{ROMAN[i] ?? i + 1}</span>
                      <span className="pl-name">{h.short ?? name}</span>
                      <span className="pl-st">
                        <small>{PF[h.type] ?? h.type}</small>
                        <b className={st.done ? "is-done" : ""}>
                          <T id={st.id} en={st.en} />
                        </b>
                      </span>
                    </span>
                    <span className="pl-sub">{sub || (h.tagline ? <L o={h} k="tagline" /> : name)}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </div>

        {/* gambar besar proyek terpilih (posisi karakter di layar aslinya) */}
        <div className="pl-art" aria-hidden="true">
          {heists.map((h, i) => {
            const img = h.shotDesktop ?? h.image ?? null;
            return (
              <figure key={h.code ?? i} className={`pl-shot ${i === sel ? "is-on" : ""}`}>
                {img ? (
                  <img src={img} alt="" loading={i < 2 ? "eager" : "lazy"} />
                ) : (
                  <b>
                    {h.code ?? ROMAN[i]}
                    <small>
                      <T id="Proyek internal — tanpa screenshot publik" en="Internal project — no public screenshots" />
                    </small>
                  </b>
                )}
              </figure>
            );
          })}
          {cur && (
            <p className="pl-cap" key={cur.code}>
              <span>{cur.code}</span>
              {cur.category && <L o={cur} k="category" />}
            </p>
          )}
        </div>
      </div>

      <div className="pl-guide" aria-hidden="true">
        <p>
          <T id="Proyek mana yang mau kamu lihat?" en="Which project do you want to view?" />
        </p>
        <small>
          <kbd>Enter</kbd> <T id="Buka" en="Open" />
        </small>
      </div>
    </section>
  );
}
