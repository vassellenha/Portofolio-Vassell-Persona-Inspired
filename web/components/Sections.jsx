import Slash from "./Slash";
import FlipCard from "./FlipCard";
import SocialStats from "./SocialStats";
import MissionLogs from "./MissionLogs";
import PlaygroundLoader from "./PlaygroundLoader";
import CopyEmail from "./CopyEmail";
import HeroCard from "./HeroCard";
import { IconGithub, IconInstagram, IconLinkedin, IconImage } from "./Icons";

const TONES = ["w", "r", "k"];
const ROTS = [-1.5, 1, -0.5];
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

function SectionTitle({ id, children, kicker, n }) {
  return (
    <div className="mb-8 sm:mb-12">
      {kicker && <p className="mb-2 text-xs font-black uppercase italic tracking-tighter text-rt sm:text-sm">{kicker}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {n ? (
          <span aria-hidden="true" className="rn" title={`Bagian ${n}`}>
            <span>{ROMAN[n]}</span>
          </span>
        ) : null}
        <h2 id={id} className="text-4xl leading-none sm:text-6xl">
          <Slash tone="r" rot={-1}>
            {children}
          </Slash>
        </h2>
      </div>
    </div>
  );
}

/* Menara siluet orisinal (rangka baja bersekat) untuk latar hero */
function Tower() {
  const rows = 11;
  return (
    <svg viewBox="0 0 200 520" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
        <path d="M100 6 L100 70" />
        <path d="M100 70 L72 520 M100 70 L128 520" />
        <path d="M86 300 L114 300 M80 380 L120 380 M76 450 L124 450" />
        {Array.from({ length: rows }, (_, i) => {
          const y = 90 + i * 38;
          const w = 8 + ((y - 70) / 450) * 20;
          const y2 = y + 38;
          const w2 = 8 + ((y2 - 70) / 450) * 20;
          return (
            <g key={i}>
              <path d={`M${100 - w} ${y} L${100 + w2} ${y2} M${100 + w} ${y} L${100 - w2} ${y2}`} />
              <path d={`M${100 - w} ${y} L${100 + w} ${y}`} />
            </g>
          );
        })}
      </g>
      <g fill="currentColor">
        <rect x="88" y="62" width="24" height="14" rx="2" />
        <circle cx="100" cy="6" r="4" />
      </g>
    </svg>
  );
}

/* ---------------- HERO ---------------- */
export function Hero({ profile }) {
  const words = profile.name.split(" ");
  const HT = ["w", "c", "w"];
  const ticker = Array.from({ length: 4 }, () => `Sistem Informasi — Telkom University  /  ${profile.title} // ${profile.nickname}  /`);

  return (
    <section id="home" aria-labelledby="hero-title" className="p5-dark p3-sky relative flex min-h-[calc(100svh-3.5rem)] flex-col justify-between overflow-hidden">
      {/* Bulan raksasa + menara + pita diagonal (dekoratif) */}
      <div aria-hidden="true" className="p3-moon" />
      <div aria-hidden="true" className="p3-tower text-[#1a56d6]">
        <Tower />
      </div>
      <svg aria-hidden="true" viewBox="0 0 400 900" preserveAspectRatio="none" className="p3-sweep">
        <path d="M0 160 C 150 330 160 600 0 880 L 0 690 C 70 560 60 400 0 300 Z" fill="#2fd9ff" />
        <path d="M0 330 C 100 430 110 600 0 760 L 0 720 C 60 600 50 470 0 380 Z" fill="#7fe9ff" opacity=".55" />
      </svg>
      <div aria-hidden="true" className="p3-ghost">VEA</div>

      {/* Kartu nama yang digantung dengan lanyard: bisa ditarik, diayun, dibalik */}
      <div className="pointer-events-none relative z-20 px-4 lg:absolute lg:inset-y-0 lg:right-0 lg:w-[38%]">
        <HeroCard name={profile.name} role="Fullstack Developer · Cloud Engineer" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 pt-8 sm:pt-12 lg:pt-16">
        <p className="mb-4 flex items-center gap-3">
          <span className="text-sm font-bold italic tracking-wide text-[#bfe9ff] sm:text-lg">PORTOFOLIO // 2026</span>
          <span aria-hidden="true" className="p3-bars"><i /><i /><i /></span>
        </p>
        <h1 id="hero-title" className="flex flex-col items-start gap-y-1 text-[clamp(2.8rem,10.5vw,8rem)] leading-[0.9] lg:max-w-[64%]">
          {words.map((w, i) => (
            <Slash key={w + i} tone={HT[i % 3]} rot={0} className={i === 1 ? "ml-[0.35em]" : i === 2 ? "-ml-[0.05em]" : ""}>
              {w}
            </Slash>
          ))}
        </h1>
        <p className="mt-6 flex flex-wrap items-center gap-3">
          <Slash tone="w" className="text-lg sm:text-2xl">
            {profile.title}
          </Slash>
          <span className="text-sm font-black uppercase italic tracking-tighter sm:text-lg">a.k.a. “{profile.nickname}”</span>
        </p>
        <p className="mt-6 max-w-xl border-l-[6px] border-[#2fd9ff] py-1 pl-4 text-base font-bold sm:text-lg">{profile.tagline}</p>

        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="#projects"
            className="-skew-x-12 bg-[#2fd9ff] px-6 py-3 text-base font-black uppercase italic tracking-tighter text-[#061a44] transition-colors duration-100 hover:bg-fg hover:text-bg"
          >
            <span className="inline-block skew-x-12">Lihat Proyek</span>
          </a>
          <a
            href="#playground"
            className="-skew-x-12 border-[3px] border-fg px-6 py-3 text-base font-black uppercase italic tracking-tighter transition-colors duration-100 hover:bg-fg hover:text-bg"
          >
            <span className="inline-block skew-x-12">Playground</span>
          </a>
        </div>
      </div>

      {/* Pita putih berjalan: dekoratif, murni CSS */}
      <div aria-hidden="true" className="p3-strip relative z-10">
        <span className="p3-slashes"><i /><i /><i /></span>
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="marquee flex w-max whitespace-nowrap font-display text-base font-black uppercase italic tracking-tighter text-[#061a44] sm:text-2xl">
            {[0, 1].map((k) => (
              <span key={k} className="flex shrink-0 gap-8 pr-8">
                {ticker.map((t, i) => (
                  <span key={i}>{t}</span>
                ))}
              </span>
            ))}
          </div>
        </div>
        <svg className="p3-emblem" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="none" stroke="#061a44" strokeWidth="4" />
          <path d="M24 3v42M3 24h42" stroke="#061a44" strokeWidth="4" />
          <path d="M24 3a21 21 0 0 1 21 21H24z M24 45A21 21 0 0 1 3 24h21z" fill="#2fd9ff" />
        </svg>
        <span className="p3-slashes"><i /><i /><i /></span>
      </div>
    </section>
  );
}

/* ---------------- PROFILE / STATS ---------------- */
export function Profile({ profile }) {
  return (
    <section id="profile" aria-labelledby="profile-title" className="p5-dark torn -mt-5 pb-20 pt-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle n={1} id="profile-title" kicker="Ringkasan profil — social stats">
          Profil
        </SectionTitle>
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="text-lg font-bold leading-snug sm:text-xl">{profile.bio}</p>
            <p className="mt-4">
              <Slash tone="r" className="text-sm sm:text-base">{profile.university}</Slash>
            </p>
            <p className="mt-6 text-xs font-black uppercase italic tracking-tighter text-mu">
              Ketuk tiap parameter untuk melihat rinciannya — dan coba klik bintang emasnya.
            </p>
          </div>
          <SocialStats stats={profile.stats} />
        </div>
      </div>
    </section>
  );
}

/* ---------------- SKILLS ---------------- */
export function Skills({ profile }) {
  return (
    <section id="skills" aria-labelledby="skills-title" className="mx-auto max-w-6xl px-4 py-20">
      <SectionTitle n={2} id="skills-title" kicker="Keahlian & teknologi">
        Skills
      </SectionTitle>
      <div className="grid gap-8 md:grid-cols-2">
        {profile.skills.map((g) => (
          <div key={g.group}>
            <h3 className="mb-3">
              <Slash tone="w" className="text-base sm:text-lg">
                {g.group}
              </Slash>
            </h3>
            <ul className="flex flex-wrap gap-2">
              {g.items.map((it) => (
                <li
                  key={it}
                  className="-skew-x-12 border-[3px] border-fg px-3 py-1 text-sm font-black uppercase italic tracking-tighter transition-colors duration-100 hover:bg-red hover:text-[#ecf3fe]"
                >
                  <span className="inline-block skew-x-12">{it}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <MissionLogs items={profile.experience} />

      <h3 className="mb-6 mt-14">
        <Slash tone="r" className="text-2xl sm:text-3xl">Sertifikat</Slash>
      </h3>
      <div className="max-w-xl overflow-hidden">
        <a href="/sertifikat-sap.jpg" target="_blank" rel="noreferrer" className="cert-frame block transition-opacity duration-100 hover:opacity-90">
          <span className="cert-ribbon" aria-hidden="true">Diperoleh</span>
          <img
            src="/sertifikat-sap.jpg"
            alt="Sertifikat Penghargaan — Asisten Praktikum Sistem Enterprise, Telkom University"
            className="block w-full"
            loading="lazy"
          />
        </a>
      </div>
      <p className="mt-3 max-w-xl text-sm text-mu">
        <span className="font-black uppercase italic tracking-tighter text-rt">Predikat Baik Sekali</span> — Asisten Praktikum Sistem Enterprise (SAP), Prodi S1 Sistem Informasi Telkom University, Semester Ganjil 2024/2025.
      </p>
    </section>
  );
}

/* ---------------- PROYEK (berkas target: foto miring + pelat judul) ---------------- */
const PF_LABEL = { all: "Semua", web: "Web App", internal: "Internal", game: "Game" };
const PF_NOIMG = { internal: "Internal perusahaan — tanpa tangkapan layar publik", web: "Situs yang sedang kamu buka" };

export function Heists({ heists }) {
  const done = heists.filter((h) => h.status === "Selesai" || h.status === "Secured").length;
  const types = ["all", ...Array.from(new Set(heists.map((h) => h.type).filter(Boolean)))];
  return (
    <section id="projects" aria-labelledby="projects-title" className="inv torn -mt-5 pb-24 pt-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle n={3} id="projects-title" kicker="Proyek — klik berkas untuk membuka detail">
          Proyek
        </SectionTitle>

        <p className="-mt-6 mb-8 flex flex-wrap gap-x-6 gap-y-1 text-xs font-black uppercase italic tracking-tighter text-mu">
          <span><span className="text-rt">{heists.length}</span> Total</span>
          <span><span className="text-rt">{done}</span> Selesai</span>
          <span><span className="text-rt">{heists.length - done}</span> Berjalan</span>
        </p>

        <div className="pf-tabs mb-10 flex flex-wrap gap-2" role="group" aria-label="Filter tipe proyek">
          {types.map((t, ti) => (
            <span key={t}>
              <input type="radio" name="pf" id={`pf-${t}`} className="peer sr-only" defaultChecked={ti === 0} />
              <label
                htmlFor={`pf-${t}`}
                className="pf-tab -skew-x-12 cursor-pointer border-2 border-fg px-3 py-1 text-xs font-black uppercase italic tracking-tighter transition-colors duration-100"
              >
                <span className="inline-block skew-x-12">{PF_LABEL[t] ?? t}</span>
              </label>
            </span>
          ))}
        </div>

        <ul className="pf-grid pj-grid">
          {heists.map((h, i) => {
            const slug = (h.code ? h.code : `vea-${String(i + 1).padStart(2, "0")}`).toLowerCase();
            const status = { Secured: "Selesai", "In Progress": "Berjalan" }[h.status] ?? h.status;
            const loot = h.loot ?? [];
            return (
              <li key={h.id ?? h.codename} data-type={h.type} className="pj">
                <a href={`/projek/${slug}`} data-nav="dagger" className="pj-shot" aria-label={`Buka detail ${h.codename}`}>
                  <span className="pj-frame">
                    <span className="pj-img">
                      {h.image ? (
                        <img src={h.image} alt={`Tampilan ${h.codename}`} loading="lazy" />
                      ) : (
                        <span className="pj-noimg">
                          <b>{h.code ?? String(i + 1).padStart(2, "0")}</b>
                          <i>{PF_NOIMG[h.type] ?? "Tanpa tangkapan layar"}</i>
                        </span>
                      )}
                    </span>
                  </span>
                  {h.code && <span className="pj-code">{h.code}</span>}
                  <span className={`pj-stamp ${status === "Selesai" ? "" : "is-wip"}`}>{status}</span>
                  <span className="pj-open">Buka berkas →</span>
                </a>

                <div className="pj-body">
                  <h3>
                    <a href={`/projek/${slug}`} data-nav="dagger" className="pj-title">
                      {h.codename}
                    </a>
                  </h3>
                  <p className="mt-4 text-[0.7rem] font-black uppercase italic tracking-tighter text-rt sm:text-xs">
                    {h.category ?? PF_LABEL[h.type] ?? "Proyek"}
                    {h.tagline && <span className="text-mu"> — {h.tagline}</span>}
                  </p>
                  <p className="mt-2 text-sm font-semibold leading-relaxed">{h.target}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Teknologi">
                    {loot.slice(0, 5).map((l) => (
                      <li key={l} className="-skew-x-12 border-2 border-current px-2 py-0.5 text-[0.7rem] font-black uppercase italic tracking-tighter">
                        <span className="inline-block skew-x-12">{l}</span>
                      </li>
                    ))}
                    {loot.length > 5 && (
                      <li className="-skew-x-12 bg-fg px-2 py-0.5 text-[0.7rem] font-black uppercase italic tracking-tighter text-bg">
                        <span className="inline-block skew-x-12">+{loot.length - 5}</span>
                      </li>
                    )}
                  </ul>
                  <p className="mt-5 flex flex-wrap items-center gap-3">
                    <a href={`/projek/${slug}`} data-nav="dagger" className="pj-btn is-main">
                      <span>
                        <IconImage width={14} height={14} /> Detail
                      </span>
                    </a>
                    {h.link && (
                      <a href={h.link} target="_blank" rel="noopener noreferrer" aria-label={`Buka kode ${h.codename} di GitHub (tab baru)`} className="pj-btn">
                        <span>
                          <IconGithub width={14} height={14} /> Kode
                        </span>
                      </a>
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------------- REFERENSI (kartu testimoni) ---------------- */
export function Confidant({ confidants }) {
  return (
    <section id="references" aria-labelledby="references-title" className="mx-auto max-w-6xl px-4 py-20">
      <SectionTitle n={4} id="references-title" kicker="Relasi profesional — klik kartu untuk membaca testimoni">
        Referensi
      </SectionTitle>
      <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {confidants.map((c, ci) => (
          <li key={c.name}>
            <FlipCard
              id={`ref-${ci}`}
              shadow="red"
              label={`Balik kartu ${c.role}: ${c.name}`}
              front={
                <div className="flex min-h-64 flex-col justify-between">
                  <div>
                    <p className="font-display text-6xl font-black italic leading-none text-rt" aria-hidden="true">
                      {String(ci + 1).padStart(2, "0")}
                    </p>
                    <p className="mt-3 text-xl font-black uppercase italic leading-tight tracking-tighter">{c.role}</p>
                    <p className="mt-1 text-sm font-bold text-mu">{c.name}</p>
                  </div>
                  <p className="text-xs font-black uppercase italic tracking-tighter text-mu">Klik untuk membaca</p>
                </div>
              }
              back={
                <div className="flex min-h-64 flex-col justify-between">
                  <div>
                    <p className="text-xs font-black uppercase italic tracking-tighter text-rt">{c.role}</p>
                    <blockquote className="mt-3 text-sm font-bold leading-snug">“{c.quote}”</blockquote>
                  </div>
                  <p className="mt-3">
                    <Slash tone="w" className="text-sm">
                      {c.name}
                    </Slash>
                  </p>
                </div>
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- PLAYGROUND ---------------- */
export function Playground() {
  return (
    <section id="playground" aria-labelledby="playground-title" className="inv torn -mt-5 pb-20 pt-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle n={5} id="playground-title" kicker="Mini-game & alat">
          Playground
        </SectionTitle>
        <p className="mb-8 max-w-xl font-bold">
          Beberapa proyek kecil interaktif. Dimuat hanya saat dibuka — tombol <kbd className="border-2 border-current px-1">M</kbd> membuka menu cepat. Ada
          kejutan kecil untuk yang menemukan kode lama.
        </p>
        <PlaygroundLoader />
      </div>
    </section>
  );
}

/* ---------------- CONTACT ---------------- */
const SOCIALS = [
  ["github", "GitHub", IconGithub],
  ["linkedin", "LinkedIn", IconLinkedin],
  ["instagram", "Instagram", IconInstagram],
];

export function Contact({ profile }) {
  return (
    <section id="contact" aria-labelledby="contact-title" className="mx-auto max-w-6xl px-4 pb-28 pt-20">
      <SectionTitle n={6} id="contact-title" kicker="Hubungi saya">
        Kontak
      </SectionTitle>
      <p className="mb-8 max-w-xl text-lg font-bold">Tertarik berkolaborasi atau punya pertanyaan? Silakan hubungi saya, akan saya balas secepatnya.</p>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <a
          href={`mailto:${profile.email}`}
          className="-skew-x-12 bg-red px-5 py-3 text-base font-black uppercase italic tracking-tighter text-[#ecf3fe] transition-colors duration-100 hover:bg-fg hover:text-bg"
        >
          <span className="inline-block skew-x-12">{profile.email}</span>
        </a>
        <CopyEmail email={profile.email} />
        <a
          href={profile.cv}
          download
          aria-label="Unduh CV (PDF)"
          className="-skew-x-12 border-[3px] border-fg px-5 py-2 text-sm font-black uppercase italic tracking-tighter transition-colors duration-100 hover:bg-fg hover:text-bg"
        >
          <span className="inline-block skew-x-12">Download CV</span>
        </a>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {SOCIALS.filter(([k]) => profile.links?.[k]).map(([k, label, Icon]) => (
          <li key={k}>
            <a
              href={profile.links[k]}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${label} (buka di tab baru)`}
              className="flex -skew-x-6 items-center gap-4 border-[3px] border-fg bg-bg p-5 shadow-[6px_6px_0_var(--red)] transition-colors duration-100 hover:bg-red hover:text-[#ecf3fe] hover:shadow-[6px_6px_0_var(--fg)]"
            >
              <Icon className="h-8 w-8 shrink-0" />
              <span className="text-xl font-black uppercase italic tracking-tighter">{label}</span>
            </a>
          </li>
        ))}
      </ul>
      <footer className="mt-20 border-t-[3px] border-fg pt-6 text-xs font-bold uppercase text-mu">
        © {new Date().getFullYear()} {profile.name} · Built with Next.js + Express · Take your time.
      </footer>
    </section>
  );
}
