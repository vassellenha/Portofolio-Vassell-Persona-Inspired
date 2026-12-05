import { notFound } from "next/navigation";
import { getSiteData } from "../../../lib/api";
import T, { L, ax } from "../../../components/T";
import { DICT } from "../../../lib/i18n";
import { IconArrowLeft, IconGithub } from "../../../components/Icons";

// Detail proyek bergaya layar status P3R: panggung laut malam, judul besar di pita miring,
// kartu putih berisi ringkasan (seperti kartu header menu P3R), daftar teknologi bernomor
// seperti daftar skill, galeri, dan navigasi L1 / R1 ke proyek sebelum / sesudahnya.
export const revalidate = 60;

const PF_LABEL = { web: "Web App", internal: "Internal", game: "Game" };
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

function slugify(h, i) {
  return (h.code ? h.code : `vea-${String(i + 1).padStart(2, "0")}`).toLowerCase();
}

export default async function ProjekDetail({ params }) {
  const { slug } = await params;
  const { heists } = await getSiteData();
  const idx = heists.findIndex((x, i) => slugify(x, i) === slug);
  if (idx < 0) notFound();
  const h = heists[idx];
  const n = heists.length;
  const prev = (idx - 1 + n) % n;
  const next = (idx + 1) % n;

  const statusLabel = { Secured: "Selesai", "In Progress": "Berjalan" }[h.status] ?? h.status;
  const done = statusLabel === "Selesai";
  const statusEn = h.en?.status ?? { Selesai: "Completed", Berjalan: "Ongoing" }[statusLabel] ?? statusLabel;
  const loot = h.loot ?? [];
  const shots = h.shots ?? [];
  const no = ROMAN[idx] ?? String(idx + 1);

  return (
    <main id="main" className="pd">
      <div className="pd-sea" aria-hidden="true">
        <span className="pd-band" />
        <span className="pd-ghost">{no}</span>
      </div>

      <div className="pd-wrap">
        <nav className="pd-top" aria-label="Project navigation">
          <a href="/proyek" data-nav="wipe" className="pd-back">
            <IconArrowLeft width={16} height={16} /> <T k="pd.back" />
          </a>
          <span className="pd-lr">
            <a href={`/projek/${slugify(heists[prev], prev)}`} data-nav="tide" data-title={heists[prev].codename} {...ax("Proyek sebelumnya", "Previous project")}>
              <kbd>L1</kbd>
            </a>
            <span className="pd-count">
              <b>{String(idx + 1).padStart(2, "0")}</b>/{String(n).padStart(2, "0")}
            </span>
            <a href={`/projek/${slugify(heists[next], next)}`} data-nav="tide" data-title={heists[next].codename} {...ax("Proyek berikutnya", "Next project")}>
              <kbd>R1</kbd>
            </a>
          </span>
        </nav>

        <header className="pd-head">
          <p className="pd-kicker">
            <span>PROJECT {no}</span>
            {h.code && <span className="pd-code">{h.code}</span>}
            <span className={`pd-status ${done ? "is-done" : ""}`}>
              <T id={statusLabel} en={statusEn} />
            </span>
          </p>
          <h1 className="pd-title">
            <span>{h.codename}</span>
          </h1>
          {h.tagline && (
            <p className="pd-tag">
              <L o={h} k="tagline" />
            </p>
          )}
        </header>

        <div className="pd-grid">
          <section className="pd-card" aria-labelledby="pd-ov">
            <h2 id="pd-ov" className="pd-card-h">
              <T id="Ringkasan" en="Overview" />
            </h2>
            <p className="pd-desc">
              <L o={h} k="target" />
            </p>
            <dl className="pd-meta">
              <div>
                <dt>
                  <T k="pd.category" />
                </dt>
                <dd>{h.category ? <L o={h} k="category" /> : PF_LABEL[h.type] ?? "—"}</dd>
              </div>
              <div>
                <dt>
                  <T id="Jenis" en="Type" />
                </dt>
                <dd>{PF_LABEL[h.type] ?? h.type ?? "—"}</dd>
              </div>
              <div>
                <dt>
                  <T k="pj.tech" />
                </dt>
                <dd>{loot.length}</dd>
              </div>
              <div>
                <dt>
                  <T k="pd.docs" />
                </dt>
                <dd>{shots.length || "—"}</dd>
              </div>
            </dl>
            {h.link && (
              <a href={h.link} target="_blank" rel="noopener noreferrer" className="pd-cta">
                <span>
                  <IconGithub width={16} height={16} /> <T k="pd.viewCode" />
                </span>
              </a>
            )}
          </section>

          <figure className="pd-shot">
            {h.image ? (
              <img src={h.image} {...ax(`${DICT.id["pj.view"]} ${h.codename}`, `${DICT.en["pj.view"]} ${h.codename}`, "alt")} />
            ) : (
              <span className="pd-noimg">
                <b>{h.code ?? no}</b>
              </span>
            )}
          </figure>
        </div>

        <section className="pd-sec" aria-labelledby="pd-tech">
          <h2 id="pd-tech" className="pd-sec-h">
            <T k="pd.techUsed" />
          </h2>
          <ol className="pd-skills">
            {loot.map((l, i) => (
              <li key={l} style={{ "--i": i }}>
                <span className="pd-sk-no">{String(i + 1).padStart(2, "0")}</span>
                <span className="pd-sk-name">{l}</span>
              </li>
            ))}
          </ol>
        </section>

        {shots.length > 0 && (
          <section className="pd-sec" aria-labelledby="pd-gal">
            <h2 id="pd-gal" className="pd-sec-h">
              <T k="pd.shots" />
            </h2>
            <ul className="pd-gallery">
              {shots.map((s) => (
                <li key={s.src}>
                  <img src={s.src} {...ax(s.alt, s.en?.alt ?? s.alt, "alt")} loading="lazy" />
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
      </div>
    </main>
  );
}
