import { notFound } from "next/navigation";
import { getSiteData } from "../../../lib/api";
import T, { L, ax } from "../../../components/T";
import { DICT } from "../../../lib/i18n";
import ProjectKeys from "../../../components/ProjectKeys";
import { IconGithub } from "../../../components/Icons";

// Detail proyek, komposisi mengikuti layar "Boss Challenge" event Recollections Under Moonlight (P5X × P3):
//  - bar atas: tombol ikon bergaris (kembali / beranda / bantuan) + pil info (periode, teknologi, status)
//  - pita putih miring: kata raksasa abu "QUEST" di belakang, nama proyek hitam miring, subjudul ungu
//  - angka besar "03" (nol pucat bergaris), di bawahnya daftar semua proyek (nomor + nama singkat),
//    terpilih = baris putih bertepi merah, lainnya hitam; chevron merah atas/bawah = proyek sebelum/berikut
//  - panel navy transparan: "Key Features" (ikon bulat ala Boss Traits) + "Tech Stack" (ala Foe Party)
//  - latar: strip navy atas + kata "PROJECTS", pelat navy kanan, belah ketupat navy bergaris biru,
//    lantai air berkilau lembut, serpihan segitiga kecil, pita cyan kanan bawah
//  - kanan: tampilan proyek melayang
//  - kanan bawah: segitiga merah "Live Demo" (ala tombol Challenge) + tombol kecil kode sumber (ala Stamina Mode)
//  Semua elemen digambar sendiri dengan CSS/SVG; tidak memakai aset game.
export const revalidate = 60;

const PF_LABEL = { web: "Web App", internal: "Internal System", game: "Game" };
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

function slugify(h, i) {
  return (h.code ? h.code : `vea-${String(i + 1).padStart(2, "0")}`).toLowerCase();
}
function status(h) {
  const id = { Secured: "Selesai", "In Progress": "Berjalan" }[h.status] ?? h.status;
  const en = h.en?.status ?? { Selesai: "Completed", Berjalan: "In Progress" }[id] ?? id;
  return { id, en, done: id === "Selesai" };
}
const BF_BUBBLES = [[4, 10, 0], [11, 6, 3], [19, 14, 6], [27, 8, 1.5], [36, 12, 8], [47, 7, 4], [55, 16, 10], [63, 9, 2.5], [71, 6, 7], [79, 13, 5], [87, 8, 9], [94, 11, 1]];
const two = (n) => String(n).padStart(2, "0");
// "Pharvia: Pharmaceutical Traceability Platform" -> ["Pharvia", "Pharmaceutical Traceability Platform"]
function splitName(s = "") {
  const i = s.indexOf(":");
  return i > 0 ? [s.slice(0, i).trim(), s.slice(i + 1).trim()] : [s, ""];
}

const Chev = ({ up }) => (
  <svg viewBox="0 0 40 26" width="40" height="26" aria-hidden="true" focusable="false">
    <path d={up ? "M4 22L20 6l16 16" : "M4 4l16 16L36 4"} />
  </svg>
);
const IcoBack = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <path d="M27 5L10 20l17 15" />
  </svg>
);
const IcoHome = () => (
  <svg viewBox="0 0 48 40" aria-hidden="true" focusable="false">
    <path d="M5 20L24 5l19 15M10 17v18h28V17M20 35V25h8v10" />
  </svg>
);
const IcoHelp = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <path d="M12 14a8 8 0 1 1 11 7.4c-2 .9-3 2.3-3 4.6" />
    <circle cx="20" cy="33" r="2.6" />
  </svg>
);
const IcoClock = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
const IcoStack = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 3l9 5-9 5-9-5z" />
    <path d="M3 13l9 5 9-5" />
  </svg>
);
// ikon fitur: dipilih dari arti teks fitur (kata kunci ID/EN), bisa ditimpa lewat data `featureIcons[i]`
const ICON = {
  ticket: <path d="M5 9a2 2 0 0 0 0 4v5h22v-5a2 2 0 0 1 0-4V4H5zM13 4v14" />,
  approval: (
    <>
      <path d="M4 8h7M4 16h7M4 24h7" />
      <path d="M16 7l2 2 4-4M16 15l2 2 4-4M16 23l2 2 4-4" />
    </>
  ),
  stopwatch: (
    <>
      <circle cx="16" cy="18" r="9" />
      <path d="M16 18v-5M13 4h6M16 4v5M24 10l2-2" />
    </>
  ),
  chatbot: (
    <>
      <rect x="5" y="8" width="22" height="15" rx="4" />
      <path d="M16 4v4M11 15h.01M21 15h.01M12 23l-3 5v-5" />
    </>
  ),
  scan: (
    <>
      <path d="M4 10V5h5M23 5h5v5M28 22v5h-5M9 27H4v-5" />
      <path d="M10 11h4v4h-4zM18 11h4v4h-4zM10 19h4v2M18 19h4v4h-4M8 16h16" />
    </>
  ),
  gauge: (
    <>
      <path d="M5 22a11 11 0 1 1 22 0" />
      <path d="M16 22l6-7M9 22h.01M23 22h.01" />
    </>
  ),
  zap: <path d="M18 3L7 18h8l-2 11 12-16h-8z" />,
  shield: (
    <>
      <path d="M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7z" />
      <rect x="12" y="14" width="8" height="7" rx="1" />
      <path d="M13.5 14v-2a2.5 2.5 0 0 1 5 0v2" />
    </>
  ),
  phone: (
    <>
      <rect x="9" y="3" width="14" height="26" rx="3" />
      <path d="M14 25h4" />
    </>
  ),
  returnBox: (
    <>
      <path d="M6 12l10-6 10 6v12l-10 6-10-6z" />
      <path d="M6 12l10 6 10-6M16 18v12" />
      <path d="M3 6a8 8 0 0 1 8-4l-2 3" />
    </>
  ),
  route: (
    <>
      <circle cx="7" cy="7" r="3" />
      <circle cx="25" cy="25" r="3" />
      <path d="M10 7h10a5 5 0 0 1 0 10h-8a5 5 0 0 0 0 10h10" />
    </>
  ),
  canvas: <path d="M4 5h24v22H4zM4 18h24M11 5v13M16 5v13M21 5v13M16 18v9" />,
  cube: (
    <>
      <path d="M16 3l11 6v14l-11 6-11-6V9z" />
      <path d="M5 9l11 6 11-6M16 15v14" />
    </>
  ),
  cartLock: (
    <>
      <path d="M3 5h4l3 14h14l3-10H9" />
      <circle cx="12" cy="26" r="2" />
      <circle cx="22" cy="26" r="2" />
    </>
  ),
  roles: (
    <>
      <circle cx="11" cy="10" r="4" />
      <circle cx="22" cy="11" r="3" />
      <path d="M3 26c0-5 4-8 8-8s8 3 8 8M19 18c4 0 9 2 9 7" />
    </>
  ),
  stock: (
    <>
      <path d="M4 27h24M7 27V15M13 27V9M19 27v-8M25 27V5" />
      <path d="M21 9l4-4 4 4" />
    </>
  ),
  hook: (
    <>
      <path d="M16 3v16a5 5 0 0 1-10 0v-3l3 2" />
      <circle cx="16" cy="3" r="1.5" />
      <path d="M22 8c3 2 4 6 2 9" />
    </>
  ),
  fish: (
    <>
      <path d="M4 16c4-6 12-8 18-4l6-4v16l-6-4c-6 4-14 2-18-4z" />
      <path d="M11 15h.01" />
    </>
  ),
  server: (
    <>
      <rect x="5" y="4" width="22" height="9" rx="2" />
      <rect x="5" y="19" width="22" height="9" rx="2" />
      <path d="M10 8.5h.01M10 23.5h.01M16 13v6" />
    </>
  ),
  save: (
    <>
      <ellipse cx="16" cy="7" rx="10" ry="4" />
      <path d="M6 7v18c0 2 4 4 10 4s10-2 10-4V7M6 16c0 2 4 4 10 4s10-2 10-4" />
    </>
  ),
  layers: (
    <>
      <path d="M16 4l12 6-12 6-12-6z" />
      <path d="M4 16l12 6 12-6M4 22l12 6 12-6" />
    </>
  ),
  gamepad: (
    <>
      <path d="M9 10h14a6 6 0 0 1 6 6v3a4 4 0 0 1-7 3l-2-2h-8l-2 2a4 4 0 0 1-7-3v-3a6 6 0 0 1 6-6z" />
      <path d="M10 14v5M7.5 16.5h5M21 15h.01M24 18h.01" />
    </>
  ),
  radar: (
    <>
      <path d="M16 3l12 9-5 15H9L4 12z" />
      <path d="M16 9l7 5-3 8h-8l-3-8z" />
    </>
  ),
  idCard: (
    <>
      <path d="M16 2v6" />
      <rect x="6" y="8" width="20" height="21" rx="3" />
      <circle cx="16" cy="16" r="3" />
      <path d="M11 25c1-3 9-3 10 0" />
    </>
  ),
  music: (
    <>
      <path d="M12 24V6l14-3v18" />
      <circle cx="8" cy="24" r="4" />
      <circle cx="22" cy="21" r="4" />
    </>
  ),
  api: (
    <>
      <path d="M10 6c-3 0-3 2-3 5s-3 5-3 5 3 2 3 5 0 5 3 5M22 6c3 0 3 2 3 5s3 5 3 5-3 2-3 5 0 5-3 5" />
      <path d="M13 16h.01M16 16h.01M19 16h.01" />
    </>
  ),
  star: <path d="M16 4l3.5 7.5 8 1-6 5.5 1.6 8L16 22l-7.1 4 1.6-8-6-5.5 8-1z" />,
};
// urutan penting: aturan yang lebih spesifik di atas
const ICON_RULES = [
  [/\bsla\b/i, "stopwatch"],
  [/persetujuan|approval/i, "approval"],
  [/asisten|assistant|chatbot|e\.v\.a/i, "chatbot"],
  [/risk score|skor risiko/i, "gauge"],
  [/tanpa (perlu )?login|without (a )?login|no login/i, "zap"],
  [/login|akses|access|rate limit/i, "shield"],
  [/responsif|responsive|mobile/i, "phone"],
  [/analisis|scan|\bqr\b|tautan/i, "scan"],
  [/retur|return/i, "returnBox"],
  [/telusur|riwayat produk|trace|hulu/i, "route"],
  [/business model|canvas/i, "canvas"],
  [/\b3d\b|sandwich|builder/i, "cube"],
  [/keranjang|checkout|cart|oversell/i, "cartLock"],
  [/back office|per peran|per role/i, "roles"],
  [/\bstok\b|stock|shift|\bkas\b|cash|excel/i, "stock"],
  [/server-authoritative|server mengatur|server controls/i, "server"],
  [/minigame|tarik pancing|pancing|reel/i, "hook"],
  [/\bikan\b|\bfish\b|kelangkaan|rarity/i, "fish"],
  [/datastore|tersimpan|saved/i, "save"],
  [/rojo|arsitektur|architecture|simulasi|simulation/i, "layers"],
  [/title screen|layar judul|transisi|transition/i, "gamepad"],
  [/social stats|mission logs?/i, "radar"],
  [/kartu nama|name card|fisika tali|rope/i, "idCard"],
  [/jukebox|sfx|audio|musik|music/i, "music"],
  [/\bapi\b|express|json/i, "api"],
  [/tiket|ticket/i, "ticket"],
];
function iconFor(text = "", override) {
  if (override && ICON[override]) return override;
  for (const [re, k] of ICON_RULES) if (re.test(text)) return k;
  return "star";
}
const Ico = ({ name, size = 26 }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
    {ICON[name] ?? ICON.star}
  </svg>
);

export default async function ProjekDetail({ params }) {
  const { slug } = await params;
  const { heists } = await getSiteData();
  const n = heists.length;
  const idx = heists.findIndex((x, i) => slugify(x, i) === slug);
  if (idx < 0) notFound();
  const h = heists[idx];
  const en = h.en ?? {};
  const st = status(h);
  const loot = h.loot ?? [];
  const shots = h.shots ?? [];
  const no = ROMAN[idx] ?? String(idx + 1);
  const desk = h.shotDesktop ?? h.image ?? null;
  const mob = h.shotMobile ?? null;
  const prev = (idx - 1 + n) % n;
  const next = (idx + 1) % n;
  const alt = ax(`${DICT.id["pj.view"]} ${h.codename}`, `${DICT.en["pj.view"]} ${h.codename}`, "alt");
  const feats = h.features ?? [];
  const [name, sub] = splitName(h.codename);
  const [, subEn] = splitName(en.codename ?? h.codename);
  const num = two(idx + 1);

  // tombol utama (segitiga merah): demo > kode > daftar proyek
  const main = h.demo
    ? { href: h.demo, ext: true, id: "Buka Demo", en: "Live Demo" }
    : h.link
      ? { href: h.link, ext: true, id: "Lihat Kode", en: "Source Code" }
      : { href: "/proyek", ext: false, id: "Semua Proyek", en: "All Projects" };

  return (
    <main id="main" className="pv">
      <ProjectKeys />

      <section className="bc" aria-label={h.codename}>
        <div className="bc-bg" aria-hidden="true">
          <span className="bc-water" />
          <span className="bc-strip">
            <b>PROJECTS</b>
          </span>
          <span className="bc-navy" />
          <span className="bc-dia">
            <i />
          </span>
          <span className="bc-shard is-1" />
          <span className="bc-shard is-2" />
          <span className="bc-shard is-3" />
          <span className="bc-corner" />
        </div>

        {/* bar atas */}
        <div className="bc-top">
          <div className="bc-icons">
            <a href="/proyek" data-nav="wipe" data-key="back" className="bc-ico" {...ax("Kembali ke Proyek", "Back to Projects")}>
              <IcoBack />
            </a>
            <a href="/" data-nav="wipe" className="bc-ico" {...ax("Beranda", "Home")}>
              <IcoHome />
            </a>
            <details className="bc-help">
              <summary className="bc-ico" {...ax("Bantuan tombol", "Controls help")}>
                <IcoHelp />
              </summary>
              <div className="bc-tip" role="note">
                <p>
                  <kbd>←</kbd> <kbd>→</kbd> <T id="pindah proyek" en="switch project" />
                </p>
                <p>
                  <kbd>Esc</kbd> <T id="kembali ke daftar" en="back to the list" />
                </p>
              </div>
            </details>
          </div>
          <ul className="bc-pills">
            {h.period && (
              <li className="bc-pill is-time">
                <IcoClock />
                <span>
                  <T id="Periode" en="Period" />:{" "}
                  <b>{en.period ? <T id={h.period} en={en.period} /> : h.period}</b>
                </span>
              </li>
            )}
            {loot.length > 0 && (
              <li className="bc-pill">
                <IcoStack />
                <b>{loot.length}</b>
                <span className="bc-pill-u">TECH</span>
              </li>
            )}
            <li className={`bc-pill is-state ${st.done ? "is-done" : ""}`}>
              <i aria-hidden="true" />
              <b>
                <T id={st.id} en={st.en} />
              </b>
            </li>
          </ul>
        </div>

        {/* pita judul */}
        <div className="bc-banner">
          <span className="bc-ghost" aria-hidden="true">
            QUEST
          </span>
          <p className="bc-kicker">
            PROJECT {no} · {PF_LABEL[h.type] ?? h.type}
          </p>
          <h1 className="bc-title">
            <span className={`bc-name ${name.length > 16 ? "is-long" : ""}`}>{name}</span>
            {sub && (
              <span className="bc-sub">
                <T id={sub} en={subEn || sub} />
              </span>
            )}
          </h1>
        </div>

        <div className="bc-num" aria-hidden="true">
          <span className="bc-num-0">{num[0]}</span>
          <span className="bc-num-1">{num[1]}</span>
        </div>

        {/* daftar Lv = semua proyek */}
        <nav className="bc-lv" aria-label={DICT.id["nav.projects"]}>
          <a href={`/projek/${slugify(heists[prev], prev)}`} data-nav="tide" data-title={heists[prev].codename} data-key="prev" className="bc-step is-up" {...ax("Proyek sebelumnya", "Previous project")}>
            <Chev up />
          </a>
          <ol>
            {heists.map((x, i) => {
              const s = status(x);
              const cur = i === idx;
              const nn = two(i + 1);
              return (
                <li key={x.code ?? i}>
                  <a href={`/projek/${slugify(x, i)}`} data-nav={cur ? undefined : "tide"} data-title={x.codename} aria-current={cur ? "page" : undefined} className={`bc-row ${cur ? "is-cur" : ""}`} {...ax(x.codename, x.en?.codename ?? x.codename)}>
                    <span className="bc-row-n">{nn}</span>
                    <span className="bc-row-t">{x.short ?? splitName(x.codename)[0]}</span>
                    <span className={`bc-row-st ${s.done ? "is-done" : ""}`} aria-hidden="true" />
                    <span className="bc-row-name">{x.codename}</span>
                  </a>
                </li>
              );
            })}
          </ol>
          <a href={`/projek/${slugify(heists[next], next)}`} data-nav="tide" data-title={heists[next].codename} data-key="next" className="bc-step" {...ax("Proyek berikutnya", "Next project")}>
            <Chev />
          </a>
        </nav>

        {/* panel traits */}
        <div className="bc-panel">
          <p className="bc-lead">
            {h.tagline && (
              <span className="bc-tag">
                <L o={h} k="tagline" />
              </span>
            )}
            <L o={h} k="target" />
          </p>
          {feats.length > 0 && (
            <>
              <h2 className="bc-tab">
                <T id="Fitur Utama" en="Key Features" />
              </h2>
              <ol className="bc-traits">
                {feats.slice(0, 5).map((f, i) => (
                  <li key={i} style={{ "--i": i }}>
                    <span className="bc-trait-ico" aria-hidden="true">
                      <Ico name={iconFor(f, h.featureIcons?.[i])} />
                      <em>{two(i + 1)}</em>
                    </span>
                    <span className="bc-trait-txt">
                      <T id={f} en={en.features?.[i] ?? f} />
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
          {loot.length > 0 && (
            <div className="bc-party">
              <h2 className="bc-tab is-sm">
                <T id="Teknologi" en="Tech Stack" />
              </h2>
              <ul>
                {loot.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* tampilan proyek ("boss") */}
        <div className={`bc-boss ${mob ? "has-mob" : ""} ${desk ? "has-desk" : ""}`}>
          <div className="bc-float">
            {desk && (
              <figure className="pv-laptop">
                <span className="pv-lid">
                  <img src={desk} {...alt} />
                </span>
                <span className="pv-base" />
              </figure>
            )}
            {mob && (
              <figure className="pv-phone">
                <img src={mob} {...alt} />
              </figure>
            )}
            {!desk && !mob && (
              <div className="bc-noimg">
                <b>{h.code ?? no}</b>
                <span>
                  <T id="Tampilan menyusul" en="Preview coming soon" />
                </span>
              </div>
            )}
          </div>
          {/* tombol aksi tepat di bawah tampilan, di atas widget jukebox */}
          <div className="bc-act">
            {h.demo && h.link && (
              <a href={h.link} target="_blank" rel="noopener noreferrer" className="bc-mode">
                <IconGithub width={34} height={34} />
                <span>
                  SOURCE
                  <br />
                  CODE
                </span>
              </a>
            )}
            {!h.demo && (
              <span className="bc-soon">
                Live Demo · <T id="SEGERA" en="SOON" />
              </span>
            )}
            <a href={main.href} {...(main.ext ? { target: "_blank", rel: "noopener noreferrer" } : { "data-nav": "wipe" })} className="bc-go">
              <span>
                <T id={main.id} en={main.en} />
              </span>
            </a>
            <p className="bc-id">ID:{h.code ?? num}</p>
          </div>
        </div>
      </section>

      {/* ===== detail di bawah layar utama: latar bawah air P3R (kilau, berkas cahaya, gelembung) ===== */}
      <section className="bf-wrap" aria-label={h.codename}>
        <div className="bf-bg" aria-hidden="true">
          <span className="bf-caus" />
          <span className="bf-shafts">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="bf-bubbles">
            {BF_BUBBLES.map(([x, sz, d], i) => (
              <i key={i} style={{ left: `${x}%`, width: sz, height: sz, animationDelay: `${-d}s`, animationDuration: `${12 + (i % 5) * 3}s` }} />
            ))}
          </span>
          <span className="bf-ghost">{name}</span>
        </div>
      <div className="bf">
        {/* BRIEFING: tantangan -> solusi -> hasil */}
        {(h.problem || h.solution || h.outcome) && (
          <section className="bf-sec" aria-labelledby="bf-brief">
            <h2 className="bf-h" id="bf-brief" data-ghost="BRIEFING">
              <span className="bf-h-no" aria-hidden="true">I</span>
              <T id="Ringkasan Misi" en="Mission Briefing" />
            </h2>
            <ol className="bf-flow">
              {h.problem && (
                <li className="bf-card">
                  <div className="bf-card-top">
                    <span className="bf-card-no">01</span>
                    <h3 className="bf-card-h">
                      <T id="Tantangan" en="The Challenge" />
                    </h3>
                  </div>
                  <p>
                    <L o={h} k="problem" />
                  </p>
                </li>
              )}
              {h.solution && (
                <li className="bf-card">
                  <div className="bf-card-top">
                    <span className="bf-card-no">02</span>
                    <h3 className="bf-card-h">
                      <T id="Solusi" en="The Solution" />
                    </h3>
                  </div>
                  <p>
                    <L o={h} k="solution" />
                  </p>
                </li>
              )}
              {(h.outcome || h.award) && (
                <li className="bf-card is-win">
                  <div className="bf-card-top">
                    <span className="bf-card-no">03</span>
                    <h3 className="bf-card-h">
                      <T id="Hasil" en="Outcome" />
                    </h3>
                  </div>
                  {h.award && (
                    <p className="bf-award">
                      <Ico name="star" size={18} />
                      <L o={h} k="award" />
                    </p>
                  )}
                  {h.outcome && (
                    <p>
                      <L o={h} k="outcome" />
                    </p>
                  )}
                </li>
              )}
            </ol>
          </section>
        )}

        {/* PERAN & KONTRIBUSI + STATUS */}
        <section className="bf-sec bf-two" aria-labelledby="bf-role">
          <div>
            <h2 className="bf-h" id="bf-role" data-ghost="PARTY">
              <span className="bf-h-no" aria-hidden="true">II</span>
              <T id="Peran Saya" en="My Role" />
            </h2>
            <div className="bf-role">
              <p className="bf-role-name">{en.role ? <T id={h.role} en={en.role} /> : h.role}</p>
              {h.team && (
                <p className="bf-role-team">
                  <Ico name="roles" size={18} />
                  <L o={h} k="team" />
                </p>
              )}
              {(h.contrib ?? []).length > 0 && (
                <ul className="bf-contrib">
                  {h.contrib.map((c, i) => (
                    <li key={i} style={{ "--i": i }}>
                      <T id={c} en={en.contrib?.[i] ?? c} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <aside className="bf-status" aria-label="Status">
            <h2 className="bf-status-h">STATUS</h2>
            <dl>
              <div>
                <dt>
                  <T k="pd.category" />
                </dt>
                <dd>{h.category ? <L o={h} k="category" /> : "—"}</dd>
              </div>
              <div>
                <dt>
                  <T id="Tipe" en="Type" />
                </dt>
                <dd>{PF_LABEL[h.type] ?? h.type ?? "—"}</dd>
              </div>
              <div>
                <dt>
                  <T id="Periode" en="Period" />
                </dt>
                <dd>{h.period ? en.period ? <T id={h.period} en={en.period} /> : h.period : "—"}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <span className={`bf-state ${st.done ? "is-done" : ""}`}>
                    <T id={st.id} en={st.en} />
                  </span>
                </dd>
              </div>
              <div>
                <dt>
                  <T id="Kode" en="Code" />
                </dt>
                <dd>{h.code ?? "—"}</dd>
              </div>
            </dl>
            {loot.length > 0 && (
              <>
                <h3 className="bf-status-sub">
                  <T id="Teknologi" en="Tech Stack" /> <b>× {loot.length}</b>
                </h3>
                <ul className="bf-tech">
                  {loot.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </>
            )}
          </aside>
        </section>

        {/* TAMPILAN APLIKASI */}
        {shots.length > 1 && (
          <section className="bf-sec" aria-labelledby="bf-shots">
            <h2 className="bf-h" id="bf-shots" data-ghost="VIEW">
              <span className="bf-h-no" aria-hidden="true">III</span>
              <T k="pd.shots" />
            </h2>
            <ul className="bf-gallery">
              {shots.map((s, i) => (
                <li key={s.src} style={{ "--i": i }}>
                  <span className="pv-phone is-sm">
                    <img src={s.src} {...ax(s.alt, s.en?.alt ?? s.alt, "alt")} loading="lazy" />
                  </span>
                  {s.alt && (
                    <p>
                      <L o={s} k="alt" />
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* QUEST BERIKUTNYA: kartu proyek sebelum & sesudah */}
        <nav className="bf-sec bf-next" {...ax("Proyek lain", "Other projects")}>
          {[
            [prev, "prev", "Sebelumnya", "Previous"],
            [next, "next", "Berikutnya", "Next"],
          ].map(([j, dir, id, enTxt]) => {
            const x = heists[j];
            const img = x.shotDesktop ?? x.image ?? null;
            return (
              <a key={dir} href={`/projek/${slugify(x, j)}`} data-nav="tide" data-title={x.codename} className={`bf-nx is-${dir}`}>
                <span className="bf-nx-img" aria-hidden="true">
                  {img ? <img src={img} alt="" loading="lazy" /> : <b>{x.code ?? two(j + 1)}</b>}
                </span>
                <span className="bf-nx-txt">
                  <em>
                    {dir === "prev" ? "‹ " : ""}
                    <T id={id} en={enTxt} />
                    {dir === "next" ? " ›" : ""}
                  </em>
                  <strong>
                    <i>{two(j + 1)}</i> {x.short ?? splitName(x.codename)[0]}
                  </strong>
                  <span>{splitName(x.codename)[1] || (x.tagline ?? "")}</span>
                </span>
              </a>
            );
          })}
        </nav>
      </div>
      </section>
    </main>
  );
}
