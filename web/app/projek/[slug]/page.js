import { notFound } from "next/navigation";
import { getSiteData } from "../../../lib/api";
import T, { L, ax } from "../../../components/T";
import { DICT } from "../../../lib/i18n";
import ProjectKeys from "../../../components/ProjectKeys";
import { IconGithub } from "../../../components/Icons";

// Detail proyek, dirujuk dari layar menu Skill / Item / Quest P3R (komposisi & tipografi; semua elemen digambar sendiri):
//  - laut malam gelap dengan berkas cahaya dan gelembung; judul raksasa miring transparan di belakang
//  - navigasi antarproyek: chevron ganda di kiri-kanan penghitung "02 / 06" (juga ← → dan Esc)
//  - perintah (Live Demo / Kode / Semua Proyek) = baris daftar gelap berpotongan miring + pil di kanan,
//    terpilih = baris putih dengan tepi merah, seperti item terpilih di menu Skill
//  - isi lengkap: ringkasan, tantangan, fitur utama, peran & tim, hasil, teknologi, tampilan, semua proyek
//  - tampilan aplikasi: screenshot asli dari situs yang sudah live, tidak dipotong (bingkai ikut rasio gambar)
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
const BUBBLES = [[6, 12, 0], [14, 8, 3.2], [22, 16, 1.4], [31, 7, 5.1], [43, 10, 2.2], [52, 18, 6.3], [61, 8, 0.8], [69, 13, 4.4], [77, 9, 2.9], [84, 17, 5.8], [91, 8, 1.9], [97, 11, 3.7], [36, 20, 7.2], [58, 9, 8.1]];

const Chev = ({ dir }) => (
  <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false" className="pv-chev">
    <g transform={dir === "l" ? "translate(40 0) scale(-1 1)" : undefined}>
      <path d="M8 6l14 14-14 14" />
      <path d="M20 6l14 14-14 14" />
    </g>
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" className="pv-ico">
    <path d="M4 12h13M12 6l6 6-6 6" />
  </svg>
);
const Pair = ({ id, en }) => (en ? <T id={id} en={en} /> : id);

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

  return (
    <main id="main" className="pv">
      <ProjectKeys />
      <div className="pv-bg" aria-hidden="true">
        <span className="pv-ghost">{h.codename}</span>
        <span className="pv-shafts">
          <i /><i /><i /><i />
        </span>
        <span className="pv-bubbles">
          {BUBBLES.map(([x, s, d], i) => (
            <i key={i} style={{ left: `${x}%`, width: s, height: s, animationDelay: `${-d}s`, animationDuration: `${10 + (i % 5) * 2}s` }} />
          ))}
        </span>
      </div>

      <div className="pv-wrap">
        <nav className="pv-nav" aria-label={DICT.id["nav.projects"]}>
          <a href={`/projek/${slugify(heists[prev], prev)}`} data-nav="tide" data-title={heists[prev].codename} data-key="prev" className="pv-step" {...ax("Proyek sebelumnya", "Previous project")}>
            <Chev dir="l" />
          </a>
          <span className="pv-count">
            <b>{String(idx + 1).padStart(2, "0")}</b>
            <i>/</i>
            {String(n).padStart(2, "0")}
          </span>
          <a href={`/projek/${slugify(heists[next], next)}`} data-nav="tide" data-title={heists[next].codename} data-key="next" className="pv-step" {...ax("Proyek berikutnya", "Next project")}>
            <Chev dir="r" />
          </a>
        </nav>

        <div className="pv-grid">
          <section className={`pv-stage ${mob ? "has-mob" : ""} ${desk ? "has-desk" : ""}`} aria-label={h.codename}>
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
              <div className="pv-empty">
                <b>{h.code ?? no}</b>
                <span>
                  <T id="Tampilan menyusul" en="Preview coming soon" />
                </span>
              </div>
            )}
          </section>

          <section className="pv-info">
            <p className="pv-kicker">
              <span className="pv-no">PROJECT {no}</span>
              <span>{PF_LABEL[h.type] ?? h.type}</span>
              {h.period && (
                <span>
                  <Pair id={h.period} en={en.period} />
                </span>
              )}
            </p>
            <h1 className="pv-title">{h.codename}</h1>
            <p className="pv-tagline">
              <span className={`pv-state ${st.done ? "is-done" : ""}`}>
                <T id={st.id} en={st.en} />
              </span>
              {h.tagline && <L o={h} k="tagline" />}
            </p>
            <p className="pv-lead">
              <L o={h} k="target" />
            </p>

            <ul className="pv-cmds">
              <li>
                {h.demo ? (
                  <a href={h.demo} target="_blank" rel="noopener noreferrer" className="pv-cmd">
                    <Arrow />
                    <span>
                      <T id="Buka Live Demo" en="Open Live Demo" />
                    </span>
                    <em className="is-live">LIVE</em>
                  </a>
                ) : (
                  <span className="pv-cmd is-off" aria-disabled="true">
                    <Arrow />
                    <span>Live Demo</span>
                    <em>
                      <T id="SEGERA" en="SOON" />
                    </em>
                  </span>
                )}
              </li>
              {h.link && (
                <li>
                  <a href={h.link} target="_blank" rel="noopener noreferrer" className="pv-cmd">
                    <IconGithub width={20} height={20} className="pv-gh" />
                    <span>
                      <T id="Lihat Kode Sumber" en="View Source Code" />
                    </span>
                    <em>GITHUB</em>
                  </a>
                </li>
              )}
              <li>
                <a href="/proyek" data-nav="wipe" data-key="back" className="pv-cmd">
                  <Arrow />
                  <span>
                    <T id="Semua Proyek" en="All Projects" />
                  </span>
                  <em>ESC</em>
                </a>
              </li>
            </ul>
          </section>
        </div>

        <div className="pv-body">
          <div className="pv-col">
            {h.problem && (
              <section className="pv-sec">
                <h2 className="pv-h" data-ghost="ISSUE">
                  <T id="Tantangan" en="The Challenge" />
                </h2>
                <p className="pv-text">
                  <L o={h} k="problem" />
                </p>
              </section>
            )}
            {feats.length > 0 && (
              <section className="pv-sec">
                <h2 className="pv-h" data-ghost="SKILL">
                  <T id="Fitur Utama" en="Key Features" />
                </h2>
                <ol className="pv-feats">
                  {feats.map((f, i) => (
                    <li key={i} style={{ "--i": i }}>
                      <span className="pv-f-no">{String(i + 1).padStart(2, "0")}</span>
                      <span>
                        <Pair id={f} en={en.features?.[i]} />
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {(h.outcome || h.award) && (
              <section className="pv-sec">
                <h2 className="pv-h" data-ghost="RESULT">
                  <T id="Hasil" en="Outcome" />
                </h2>
                {h.award && (
                  <p className="pv-award">
                    <span aria-hidden="true">★</span> <L o={h} k="award" />
                  </p>
                )}
                {h.outcome && (
                  <p className="pv-text">
                    <L o={h} k="outcome" />
                  </p>
                )}
              </section>
            )}
          </div>

          <aside className="pv-side">
            <section className="pv-card">
              <h2 className="pv-card-h">STATUS</h2>
              <dl className="pv-stats">
                <div>
                  <dt>
                    <T id="Peran" en="Role" />
                  </dt>
                  <dd>{h.role ?? "—"}</dd>
                </div>
                <div>
                  <dt>Tim</dt>
                  <dd>{h.team ? <L o={h} k="team" /> : "—"}</dd>
                </div>
                <div>
                  <dt>
                    <T k="pd.category" />
                  </dt>
                  <dd>{h.category ? <L o={h} k="category" /> : "—"}</dd>
                </div>
                <div>
                  <dt>Code</dt>
                  <dd>{h.code ?? "—"}</dd>
                </div>
              </dl>
            </section>
            {loot.length > 0 && (
              <section className="pv-card">
                <h2 className="pv-card-h">
                  <T id="TEKNOLOGI" en="TECH STACK" />
                  <b>× {loot.length}</b>
                </h2>
                <ul className="pv-tech">
                  {loot.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>

        {shots.length > 1 && (
          <section className="pv-sec">
            <h2 className="pv-h" data-ghost="VIEW">
              <T k="pd.shots" />
            </h2>
            <ul className="pv-gallery">
              {shots.map((s) => (
                <li key={s.src}>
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

        <section className="pv-sec">
          <h2 className="pv-h" data-ghost="QUEST">
            <T id="Semua Proyek" en="All Projects" />
          </h2>
          <ol className="pv-list">
            <li className="pv-list-head" aria-hidden="true">
              <span>No.</span>
              <span>
                <T id="Proyek" en="Project" />
              </span>
              <span>Status</span>
            </li>
            {heists.map((x, i) => {
              const s = status(x);
              const cur = i === idx;
              return (
                <li key={x.code ?? i}>
                  <a href={`/projek/${slugify(x, i)}`} data-nav={cur ? undefined : "tide"} data-title={x.codename} aria-current={cur ? "page" : undefined} className={`pv-row ${cur ? "is-cur" : ""}`}>
                    <span className="pv-r-no">{String(i + 1).padStart(2, "0")}</span>
                    <span className="pv-r-name">{x.codename}</span>
                    <span className={`pv-state is-sm ${s.done ? "is-done" : ""}`}>
                      <T id={s.id} en={s.en} />
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
          <p className="pv-guide">
            <span>
              <T id="Proyek mana yang mau kamu lihat?" en="Which project do you want to view?" />
            </span>
            <small>Guide</small>
          </p>
        </section>
      </div>
    </main>
  );
}
