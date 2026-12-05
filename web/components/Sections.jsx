import Slash from "./Slash";
import TarotCard, { BurnDefs } from "./TarotCard";
import SocialStats from "./SocialStats";
import MissionLogs from "./MissionLogs";
import PlaygroundLoader from "./PlaygroundLoader";
import CopyEmail from "./CopyEmail";
import HeroCard from "./HeroCard";
import MenuButton from "./MenuButton";
import T, { L, ax } from "./T";
import { DICT } from "../lib/i18n";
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
          <span aria-hidden="true" className="rn" {...ax(`${DICT.id["sec.part"]} ${n}`, `${DICT.en["sec.part"]} ${n}`, "title")}>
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

/* Menara bertingkat orisinal: tiang, pelataran yang melebar ke bawah, kaki berbracing, jarum di puncak */
function Tower() {
  const tiers = [
    [110, 22], [172, 30], [242, 40], [320, 52], [404, 66],
  ];
  const legs = [];
  tiers.forEach(([y, w], i) => {
    const next = tiers[i + 1] ?? [490, 80];
    const [y2, w2] = next;
    legs.push(
      <g key={i}>
        <path d={`M${100 - w + 4} ${y + 8} L${100 - w2 + 6} ${y2} M${100 + w - 4} ${y + 8} L${100 + w2 - 6} ${y2}`} />
        <path d={`M${100 - w + 4} ${y + 8} L${100 + w2 - 6} ${y2} M${100 + w - 4} ${y + 8} L${100 - w2 + 6} ${y2}`} opacity=".7" />
      </g>,
    );
  });
  return (
    <svg viewBox="0 0 200 520" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <g fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinejoin="round">{legs}</g>
      <g fill="currentColor">
        <path d="M100 4 L106 96 L94 96 Z" />
        <path d="M94 96 L106 96 L112 112 L88 112 Z" />
        {tiers.map(([y, w], i) => (
          <g key={i}>
            <path d={`M${100 - w} ${y + 10} L${100 - w + 6} ${y - 2} L${100 + w - 6} ${y - 2} L${100 + w} ${y + 10} L${100 + w - 4} ${y + 18} L${100 - w + 4} ${y + 18} Z`} />
            <rect x={100 - w + 8} y={y + 18} width={2 * w - 16} height="6" />
          </g>
        ))}
        <rect x="64" y="486" width="72" height="34" />
      </g>
    </svg>
  );
}

/* Bulan: bercak biru-putih dari noise fraktal (dua oktaf) di atas cakram terang */
function Moon() {
  // Bulan hidup: tekstur kawah berputar pelan, cahaya bernapas, berkas cahaya memancar.
  // Bayangan bola & kilau tetap diam supaya terasa bulat. Semua animasi hanya transform/opacity (ringan).
  return (
    <div className="p3-moon" aria-hidden="true">
      <span className="p3m-rays" />
      <span className="p3m-glow" />
      <svg viewBox="0 0 400 400" className="p3m-tex">
        <defs>
          <clipPath id="p3m-clip"><circle cx="200" cy="200" r="197" /></clipPath>
          <radialGradient id="p3m-base" cx="50%" cy="50%" r="60%">
            <stop offset="0" stopColor="#eef8ff" />
            <stop offset=".7" stopColor="#cfeaff" />
            <stop offset="1" stopColor="#a8d4ff" />
          </radialGradient>
          <filter id="p3m-big" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.011 0.016" numOctaves="5" seed="12" />
            <feColorMatrix values="0 0 0 0 .45  0 0 0 0 .72  0 0 0 0 1  8 0 0 0 -4.3" />
          </filter>
          <filter id="p3m-fine" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="4" />
            <feColorMatrix values="0 0 0 0 .1  0 0 0 0 .38  0 0 0 0 .9  10 0 0 0 -5.9" />
          </filter>
        </defs>
        <g clipPath="url(#p3m-clip)">
          <circle cx="200" cy="200" r="198" fill="url(#p3m-base)" />
          <rect width="400" height="400" filter="url(#p3m-big)" opacity=".5" />
          <rect width="400" height="400" filter="url(#p3m-fine)" opacity=".3" />
        </g>
      </svg>
      <span className="p3m-shade" />
    </div>
  );
}

/* Gedung sekolah: atap miring berpagar, jendela berkisi, jendela bulat berpalang */
function Building() {
  const wins = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) wins.push([36 + c * 44, 120 + r * 48]);
  return (
    <svg viewBox="-360 0 1000 230" className="p3-bldg" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
      <path d="M-360 120 L0 78 L640 14 L640 230 L-360 230 Z" fill="#06246b" />
      <path d="M-360 112 L0 70 L640 6" stroke="#7fc0ff" strokeWidth="3" fill="none" />
      <path d="M-360 120 L0 78 L640 14" stroke="#7fc0ff" strokeWidth="2" fill="none" opacity=".7" />
      <g stroke="#7fc0ff" strokeWidth="1.6" opacity=".75">
        {Array.from({ length: 50 }, (_, i) => (
          <path key={i} d={`M${-360 + i * 20} ${112 - i * 1.7 + (i > 18 ? 0 : 0)} v8`} />
        ))}
      </g>
      <rect x="318" y="38" width="322" height="192" fill="#08308f" />
      <path d="M318 38 L640 12" stroke="#a7d4ff" strokeWidth="2" opacity=".6" />
      {wins.map(([x, y], i) => (
        <g key={i}>
          <rect x={x} y={y} width="22" height="28" fill="#cfeeff" opacity={i % 5 === 3 ? 0.2 : 0.7} />
          <path d={`M${x + 11} ${y} v28 M${x} ${y + 14} h22`} stroke="#06246b" strokeWidth="2" />
        </g>
      ))}
      <g transform="translate(470 104)">
        <circle r="38" fill="#0b3aa6" stroke="#9fd0ff" strokeWidth="5" />
        <path d="M-38 0 H38 M0 -38 V38" stroke="#9fd0ff" strokeWidth="5" />
        <circle r="10" fill="#cfeeff" />
      </g>
      <rect x="540" y="60" width="70" height="140" fill="#06246b" opacity=".55" />
    </svg>
  );
}

/* ---------------- HERO ---------------- */
export function Hero({ profile }) {
  const words = profile.name.split(" ");
  const HT = ["w", "c", "w"];
  const ticker = Array.from({ length: 4 }, (_, i) => (
    <span key={i}>
      <T k="hero.ticker" />  /  {profile.title} // {profile.nickname}  /
    </span>
  ));

  return (
    <section id="home" aria-labelledby="hero-title" className="p5-dark p3-sky relative flex min-h-[calc(100svh-3.5rem)] flex-col justify-between overflow-hidden">
      {/* Bulan + menara + gedung + pita diagonal (dekoratif) */}
      <Moon />
      <div aria-hidden="true" className="p3-tower text-[#0b3399]">
        <Tower />
      </div>
      <Building />
      <svg aria-hidden="true" viewBox="0 0 400 900" preserveAspectRatio="none" className="p3-sweep">
        <path d="M0 160 C 150 330 160 600 0 880 L 0 690 C 70 560 60 400 0 300 Z" fill="#2fd9ff" />
        <path d="M0 330 C 100 430 110 600 0 760 L 0 720 C 60 600 50 470 0 380 Z" fill="#7fe9ff" opacity=".55" />
      </svg>
      <div aria-hidden="true" className="p3-ghost">VEA</div>

      {/* Kartu nama yang digantung dengan lanyard: bisa ditarik, diayun, dibalik */}
      <div className="pointer-events-none relative z-20 px-4 lg:absolute lg:inset-y-0 lg:right-0 lg:w-[38%]">
        <HeroCard name={profile.name} role={DICT.id["hero.role"]} />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 pt-8 sm:pt-12 lg:pt-16">
        <p className="mb-4 flex items-center gap-3">
          <span className="text-sm font-bold italic tracking-wide text-[#bfe9ff] sm:text-lg"><T id="PORTOFOLIO // 2026" en="PORTFOLIO // 2026" /></span>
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
        <p className="mt-6 max-w-xl border-l-[6px] border-[#2fd9ff] py-1 pl-4 text-base font-bold sm:text-lg">
          <L o={profile} k="tagline" />
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <MenuButton className="-skew-x-12 bg-[#ecf3fe] px-6 py-3 text-base font-black uppercase italic tracking-tighter text-[#061a44] transition-colors duration-100 hover:bg-[#ff1438] hover:text-[#ecf3fe]" />
          <a
            href="/proyek"
            data-nav="wipe"
            className="-skew-x-12 bg-[#2fd9ff] px-6 py-3 text-base font-black uppercase italic tracking-tighter text-[#061a44] transition-colors duration-100 hover:bg-fg hover:text-bg"
          >
            <span className="inline-block skew-x-12">
              <T k="hero.projects" />
            </span>
          </a>
          <a
            href="/playground"
            data-nav="wipe"
            className="-skew-x-12 border-[3px] border-fg px-6 py-3 text-base font-black uppercase italic tracking-tighter transition-colors duration-100 hover:bg-fg hover:text-bg"
          >
            <span className="inline-block skew-x-12">
              <T k="nav.playground" />
            </span>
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
                {ticker}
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
        <SectionTitle n={1} id="profile-title" kicker={<T k="pf.kicker" />}>
          <T k="pf.title" />
        </SectionTitle>
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="text-lg font-bold leading-snug sm:text-xl">
              <L o={profile} k="bio" />
            </p>
            <p className="mt-4">
              <Slash tone="r" className="text-sm sm:text-base">
                <L o={profile} k="university" />
              </Slash>
            </p>
            <p className="mt-6 text-xs font-black uppercase italic tracking-tighter text-mu">
              <T k="pf.hint" />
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
      <SectionTitle n={2} id="skills-title" kicker={<T k="sk.kicker" />}>
        Skills
      </SectionTitle>
      <div className="grid gap-8 md:grid-cols-2">
        {profile.skills.map((g) => (
          <div key={g.group}>
            <h3 className="mb-3">
              <Slash tone="w" className="text-base sm:text-lg">
                <L o={g} k="group" />
              </Slash>
            </h3>
            <ul className="flex flex-wrap gap-2">
              {g.items.map((it, ii) => (
                <li
                  key={it}
                  className="-skew-x-12 border-[3px] border-fg px-3 py-1 text-sm font-black uppercase italic tracking-tighter transition-colors duration-100 hover:bg-red hover:text-[#ecf3fe]"
                >
                  <span className="inline-block skew-x-12">
                    <T id={it} en={g.en?.items?.[ii] ?? it} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <MissionLogs items={profile.experience} />

      <h3 className="mb-6 mt-14">
        <Slash tone="r" className="text-2xl sm:text-3xl">
          <T k="sk.cert" />
        </Slash>
      </h3>
      <div className="max-w-xl overflow-hidden">
        <a href="/sertifikat-sap.jpg" target="_blank" rel="noreferrer" className="cert-frame block transition-opacity duration-100 hover:opacity-90">
          <span className="cert-ribbon" aria-hidden="true">
            <T k="sk.certBadge" />
          </span>
          <img
            src="/sertifikat-sap.jpg"
            {...ax(DICT.id["sk.certAlt"], DICT.en["sk.certAlt"], "alt")}
            className="block w-full"
            loading="lazy"
          />
        </a>
      </div>
      <p className="mt-3 max-w-xl text-sm text-mu">
        <span className="font-black uppercase italic tracking-tighter text-rt">
          <T k="sk.certNote1" />
        </span>
        <T k="sk.certNote2" />
      </p>
    </section>
  );
}

/* ---------------- PROYEK (berkas target: foto miring + pelat judul) ---------------- */
const PF_LABEL = { all: <T k="pj.all" />, web: "Web App", internal: "Internal", game: "Game" };
const PF_NOIMG = { internal: <T k="pj.noimgInternal" />, web: <T k="pj.noimgWeb" /> };

export function Heists({ heists }) {
  const done = heists.filter((h) => h.status === "Selesai" || h.status === "Secured").length;
  const types = ["all", ...Array.from(new Set(heists.map((h) => h.type).filter(Boolean)))];
  return (
    <section id="projects" aria-labelledby="projects-title" className="inv torn -mt-5 pb-24 pt-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle n={3} id="projects-title" kicker={<T k="pj.kicker" />}>
          <T k="nav.projects" />
        </SectionTitle>

        <p className="-mt-6 mb-8 flex flex-wrap gap-x-6 gap-y-1 text-xs font-black uppercase italic tracking-tighter text-mu">
          <span>
            <span className="text-rt">{heists.length}</span> <T k="pj.total" />
          </span>
          <span>
            <span className="text-rt">{done}</span> <T k="pj.done" />
          </span>
          <span>
            <span className="text-rt">{heists.length - done}</span> <T k="pj.wip" />
          </span>
        </p>

        <div className="pf-tabs mb-10 flex flex-wrap gap-2" role="group" {...ax(DICT.id["pj.filter"], DICT.en["pj.filter"])}>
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
            const statusEn = h.en?.status ?? { Selesai: "Completed", Berjalan: "Ongoing" }[status] ?? status;
            const loot = h.loot ?? [];
            return (
              <li key={h.id ?? h.codename} data-type={h.type} className="pj">
                <a href={`/projek/${slug}`} data-nav="dagger" className="pj-shot" {...ax(`${DICT.id["pj.openDetail"]} ${h.codename}`, `${DICT.en["pj.openDetail"]} ${h.codename}`)}>
                  <span className="pj-frame">
                    <span className="pj-img">
                      {h.image ? (
                        <img src={h.image} {...ax(`${DICT.id["pj.view"]} ${h.codename}`, `${DICT.en["pj.view"]} ${h.codename}`, "alt")} loading="lazy" />
                      ) : (
                        <span className="pj-noimg">
                          <b>{h.code ?? String(i + 1).padStart(2, "0")}</b>
                          <i>{PF_NOIMG[h.type] ?? <T k="pj.noimg" />}</i>
                        </span>
                      )}
                    </span>
                  </span>
                  {h.code && <span className="pj-code">{h.code}</span>}
                  <span className={`pj-stamp ${status === "Selesai" ? "" : "is-wip"}`}><T id={status} en={statusEn} />
                  </span>
                  <span className="pj-open">
                    <T k="pj.open" />
                  </span>
                </a>

                <div className="pj-body">
                  <h3>
                    <a href={`/projek/${slug}`} data-nav="dagger" className="pj-title">
                      {h.codename}
                    </a>
                  </h3>
                  <p className="mt-4 text-[0.7rem] font-black uppercase italic tracking-tighter text-rt sm:text-xs">
                    {h.category ? <L o={h} k="category" /> : PF_LABEL[h.type] ?? <T k="nav.projects" />}
                    {h.tagline && (
                      <span className="text-mu">
                        {" "}
                        — <L o={h} k="tagline" />
                      </span>
                    )}
                  </p>
                  <p className="mt-2 text-sm font-semibold leading-relaxed">
                    <L o={h} k="target" />
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-1.5" {...ax(DICT.id["pj.tech"], DICT.en["pj.tech"])}>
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
                        <IconImage width={14} height={14} /> <T k="pj.detail" />
                      </span>
                    </a>
                    {h.link && (
                      <a href={h.link} target="_blank" rel="noopener noreferrer" {...ax(`${h.codename}: ${DICT.id["pj.openCode"]}`, `${h.codename}: ${DICT.en["pj.openCode"]}`)} className="pj-btn">
                        <span>
                          <IconGithub width={14} height={14} /> <T k="pj.code" />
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
      <SectionTitle n={4} id="references-title" kicker={<T k="rf.kicker" />}>
        <T k="rf.title" />
      </SectionTitle>
      <BurnDefs />
      <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        {confidants.map((c, ci) => (
          <li key={c.name} className={ci % 2 ? "rotate-[1.2deg]" : "-rotate-[1.2deg]"}>
            <TarotCard id={`ref-${ci}`} index={ci} role={c.role} name={c.name} quote={c.quote} en={c.en} />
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
        <SectionTitle n={5} id="playground-title" kicker={<T k="pg.kicker" />}>
          <T k="nav.playground" />
        </SectionTitle>
        <p className="mb-8 max-w-xl font-bold">
          <T k="pg.p1" />
          <kbd className="border-2 border-current px-1">M</kbd>
          <T k="pg.p2" />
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
      <SectionTitle n={6} id="contact-title" kicker={<T k="ct.kicker" />}>
        <T k="ct.title" />
      </SectionTitle>
      <p className="mb-8 max-w-xl text-lg font-bold">
        <T k="ct.p" />
      </p>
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
          {...ax(DICT.id["ct.cvAria"], DICT.en["ct.cvAria"])}
          className="-skew-x-12 border-[3px] border-fg px-5 py-2 text-sm font-black uppercase italic tracking-tighter transition-colors duration-100 hover:bg-fg hover:text-bg"
        >
          <span className="inline-block skew-x-12">
            <T k="ct.cv" />
          </span>
        </a>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {SOCIALS.filter(([k]) => profile.links?.[k]).map(([k, label, Icon]) => (
          <li key={k}>
            <a
              href={profile.links[k]}
              target="_blank"
              rel="noopener noreferrer"
              {...ax(`${label} ${DICT.id["ct.newTab"]}`, `${label} ${DICT.en["ct.newTab"]}`)}
              className="flex -skew-x-6 items-center gap-4 border-[3px] border-fg bg-bg p-5 shadow-[6px_6px_0_var(--red)] transition-colors duration-100 hover:bg-red hover:text-[#ecf3fe] hover:shadow-[6px_6px_0_var(--fg)]"
            >
              <Icon className="h-8 w-8 shrink-0" />
              <span className="text-xl font-black uppercase italic tracking-tighter">{label}</span>
            </a>
          </li>
        ))}
      </ul>
      <footer className="mt-20 border-t-[3px] border-fg pt-6 text-xs font-bold uppercase text-mu">
        © {new Date().getFullYear()} {profile.name} · <T k="ct.footer" />
      </footer>
    </section>
  );
}
