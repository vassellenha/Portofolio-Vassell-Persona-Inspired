"use client";
// Social Link versi sederhana: 4 kartu teman bergaya daftar Social Link P3R.
// Tiap kartu = kartu arcana + nomor, nama, peran, RANK (angka + 10 pip), dan tombol ke portofolio mereka.
// Data: data/confidants.json  ->  { name, role, rank (1-10), link, arcana, arcanaNo, en: { role } }
// link kosong = tombol tampil sebagai "Segera" (belum bisa diklik).
import ArcanaCard from "./ArcanaCard";
import T, { L, ax } from "./T";
import { playSfx } from "../lib/sfx";

const MAXR = 10;

export default function SocialLink({ confidants = [] }) {
  const list = confidants.slice(0, 4);
  return (
    <ul className="sl4" {...ax("Social Link: teman dan portofolio mereka", "Social Link: friends and their portfolios")}>
      {list.map((c, i) => {
        const rank = Math.max(1, Math.min(MAXR, Number(c.rank) || 1));
        const max = rank >= MAXR;
        const has = !!c.link;
        return (
          <li key={i} className="sl4-item" style={{ "--i": i }}>
            <article className="sl4-card">
              <span className="sl4-shine" aria-hidden="true" />
              <ArcanaCard arcana={c.arcana} no={c.arcanaNo} className="sl4-arc" />
              <div className="sl4-body">
                <p className="sl4-arcana">
                  <span>{c.arcanaNo}</span> {c.arcana}
                </p>
                <h3 className="sl4-name">{c.name}</h3>
                <p className="sl4-role">
                  <L o={c} k="role" />
                </p>
                <div className="sl4-rank" {...ax(`Rank ${rank} dari ${MAXR}`, `Rank ${rank} of ${MAXR}`)} role="img">
                  <span className="sl4-rank-l">RANK</span>
                  <b>{max ? "MAX" : rank}</b>
                  <span className="sl4-pips" aria-hidden="true">
                    {Array.from({ length: MAXR }, (_, k) => (
                      <i key={k} className={k < rank ? "on" : ""} />
                    ))}
                  </span>
                </div>
                {has ? (
                  <a className="sl4-go" href={c.link} target="_blank" rel="noopener noreferrer" onClick={() => playSfx("open")}>
                    <span>
                      <T id="Lihat Portofolio" en="Visit Portfolio" /> ↗
                    </span>
                  </a>
                ) : (
                  <span className="sl4-go is-soon" aria-disabled="true">
                    <span>
                      <T id="Segera" en="Coming soon" />
                    </span>
                  </span>
                )}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
