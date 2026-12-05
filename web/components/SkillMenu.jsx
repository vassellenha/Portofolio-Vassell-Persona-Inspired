"use client";
// Skills bergaya menu Skill P3R (rujukan tata letak; desain & ikon sendiri):
//  tab kategori dengan chevron kiri-kanan, daftar baris gelap berpotongan miring, ikon elemen per kategori,
//  pil di kanan (jumlah proyek yang memakai skill itu), baris terpilih = putih bertepi merah,
//  pil "Info" + keterangan skill terpilih, teks panduan di kanan bawah.
// Keterangan dihitung dari data: proyek mana saja yang memakai skill itu (heists[].loot).
import { useMemo, useState } from "react";
import { useX } from "../lib/useLang";
import { playSfx } from "../lib/sfx";
import { TECH_ICONS } from "../lib/techIcons";

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
// skill -> logo resmi (Simple Icons, tanpa latar). Yang tidak punya logo memakai ikon garis LINE di bawah.
const LOGO = {
  nextjs: "nextdotjs", react: "react", tailwindcss: "tailwindcss", javascript: "javascript", htmlcss: "html5",
  nodejs: "nodedotjs", express: "express", laravel: "laravel", gitgithub: "git", github: "github", git: "git",
  vercel: "vercel", render: "render", vscode: "visualstudiocode", figma: "figma", saperp: "sap", sap: "sap",
};
const LINE = {
  restapi: <path d="M4 8h10M10 4l4 4-4 4M20 16H10M14 12l-4 4 4 4" />,
  sql: <path d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />,
  jsondatalayer: <path d="M8 3c-2 0-3 1-3 3v3c0 1.5-1 2.5-2 3 1 .5 2 1.5 2 3v3c0 2 1 3 3 3M16 3c2 0 3 1 3 3v3c0 1.5 1 2.5 2 3-1 .5-2 1.5-2 3v3c0 2-1 3-3 3" />,
  sisteminformasi: <path d="M3 4h18v12H3zM8 20h8M12 16v4M7 9h4M7 12h7" />,
  analisissistem: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  uiux: <path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15 15h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 11h.01M10 7h.01M15 7h.01" />,
  businessplan: <path d="M3 7h18v13H3zM8 7V4h8v3M3 12h18" />,
};
function SkillIcon({ name, fallback }) {
  const k = norm(name);
  const logo = TECH_ICONS[LOGO[k]];
  if (logo) return <svg className="skm-logo" viewBox="0 0 24 24" aria-hidden="true"><path d={logo} /></svg>;
  return <svg className="skm-ico" viewBox="0 0 24 24" aria-hidden="true">{LINE[k] ?? fallback}</svg>;
}
const ICON = {
  0: <path d="M3 12l5-6h8l5 6-5 6H8z M9 12h6" />, // frontend: kristal
  1: <path d="M4 7h16v4H4z M4 13h16v4H4z M7 9h.01 M7 15h.01" />, // backend: server
  2: <path d="M14 4l6 6-9 9H5v-6z M12 6l6 6" />, // tools: kunci pas
  3: <path d="M12 3l2.6 5.6L20 9.5l-4 4 1 5.8L12 16.6 7 19.3l1-5.8-4-4 5.4-.9z" />, // domain: bintang
};

export default function SkillMenu({ groups = [], heists = [] }) {
  const x = useX();
  const [tab, setTab] = useState(0);
  const [sel, setSel] = useState(0);
  const g = groups[tab] ?? { items: [] };
  const items = g.items ?? [];
  const usage = useMemo(() => {
    const m = {};
    for (const grp of groups)
      for (const it of grp.items ?? []) {
        const k = norm(it);
        m[it] = heists.filter((h) => (h.loot ?? []).some((l) => {
          const n = norm(l);
          return n && (n === k || n.includes(k) || k.includes(n)) && Math.min(n.length, k.length) >= 3;
        }));
      }
    return m;
  }, [groups, heists]);

  const go = (d) => {
    playSfx("flip");
    setTab((t) => (t + d + groups.length) % groups.length);
    setSel(0);
  };
  const cur = items[sel];
  const curEn = g.en?.items?.[sel] ?? cur;
  const used = usage[cur] ?? [];
  const groupName = (grp) => x(grp.group, grp.en?.group ?? grp.group);

  return (
    <div className="skm">
      <div className="skm-tabs" role="tablist" aria-label="Skill">
        <button type="button" className="skm-chev is-l" onClick={() => go(-1)} aria-label={x("Kategori sebelumnya", "Previous category")}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M32 6L18 20l14 14M20 6L6 20l14 14" /></svg>
        </button>
        <div className="skm-tablist">
          {groups.map((grp, i) => (
            <button key={grp.group} type="button" role="tab" aria-selected={i === tab} className={`skm-tab ${i === tab ? "on" : ""}`} onClick={() => { if (i !== tab) { playSfx("flip"); setTab(i); setSel(0); } }}>
              {groupName(grp)}
            </button>
          ))}
        </div>
        <button type="button" className="skm-chev" onClick={() => go(1)} aria-label={x("Kategori berikutnya", "Next category")}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 6l14 14L8 34M20 6l14 14-14 14" /></svg>
        </button>
      </div>

      <div className="skm-body">
        <span className="skm-ghost" aria-hidden="true">{groupName(g)}</span>
        <ul className="skm-list" role="listbox" aria-label={groupName(g)} key={tab}>
          {items.map((it, i) => {
            const n = (usage[it] ?? []).length;
            return (
              <li key={it} style={{ "--i": i }}>
                <button
                  type="button"
                  role="option"
                  aria-selected={i === sel}
                  className={`skm-row ${i === sel ? "on" : ""}`}
                  onMouseEnter={(e) => e.nativeEvent.pointerType !== "touch" && i !== sel && (playSfx("move"), setSel(i))}
                  onFocus={() => setSel(i)}
                  onClick={() => setSel(i)}
                >
                  <SkillIcon name={it} fallback={ICON[tab % 4]} />
                  <span className="skm-name">{x(it, g.en?.items?.[i] ?? it)}</span>
                  <span className={`skm-cost ${n ? "" : "is-zero"}`}>
                    {n ? <>{n}<small>{x(" PROYEK", n > 1 ? " PROJECTS" : " PROJECT")}</small></> : <small>CORE</small>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="skm-info" aria-live="polite">
          <span className="skm-info-pill">Info</span>
          <p>
            {cur ? (
              used.length ? (
                <>
                  <b>{x(cur, curEn)}</b> {x("dipakai di", "used in")} {used.map((h) => h.codename).join(", ")}.
                </>
              ) : (
                <>
                  <b>{x(cur, curEn)}</b> {x("dipakai dalam studi, magang, dan kerja tim sehari-hari.", "used in study, internship, and everyday team work.")}
                </>
              )
            ) : null}
          </p>
        </div>
        <p className="skm-guide">
          <span>{x("Skill mana yang mau kamu lihat?", "Which skill do you want to view?")}</span>
          <small>Guide</small>
        </p>
      </div>
    </div>
  );
}
