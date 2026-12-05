import T, { ax } from "./T";
// Kartu arcana yang bisa dibalik (CSS-only, Server Component): checkbox tersembunyi + label.
// Keyboard: Tab ke checkbox, Space/Enter membalik. Sisi yang tidak aktif visibility:hidden supaya tidak bisa di-Tab.
// Tepinya "terbakar": lapisan bingkai dirusak filter SVG #tc-burn (turbulence + displacement) + arang + bara cyan.
const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

const S = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" };
// Empat lambang orisinal (bulan, jam pasir, kunci, bintang kompas)
const EMBLEMS = [
  <g key="moon">
    <circle cx="50" cy="50" r="38" {...S} strokeWidth="3" />
    <path d="M62 22a29 29 0 1 0 0 56a23 23 0 1 1 0-56z" fill="currentColor" />
    <path d="M30 26l2 5 5 2-5 2-2 5-2-5-5-2 5-2z M74 62l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="currentColor" />
  </g>,
  <g key="glass">
    <path d="M28 16h44M28 84h44" {...S} strokeWidth="6" />
    <path d="M33 16c0 24 14 26 17 34c-3 8-17 10-17 34M67 16c0 24-14 26-17 34c3 8 17 10 17 34" {...S} strokeWidth="4" />
    <path d="M38 80c4-9 20-9 24 0zM46 48l4-7 4 7z" fill="currentColor" />
  </g>,
  <g key="key">
    <circle cx="50" cy="29" r="17" {...S} strokeWidth="6" />
    <circle cx="50" cy="29" r="5" fill="currentColor" />
    <path d="M50 46v42M50 68h15M50 80h10" {...S} strokeWidth="6" />
  </g>,
  <g key="star">
    <path d="M50 6l7 36 37 8-37 8-7 36-7-36-37-8 37-8z" fill="currentColor" />
    <circle cx="50" cy="50" r="40" {...S} strokeWidth="3" />
    <path d="M22 22l15 15M78 22L63 37M22 78l15-15M78 78L63 63" {...S} strokeWidth="4" />
  </g>,
];

const EMBERS = [
  ["6%", "30%", 0], ["3%", "62%", 1.1], ["94%", "22%", 0.6], ["97%", "55%", 1.7], ["88%", "96%", 0.3], ["12%", "98%", 1.4], ["50%", "1%", 0.9], ["72%", "99%", 2.1],
];

function Frame({ children, tone }) {
  return (
    <>
      <span aria-hidden="true" className="tc-burn" />
      <span aria-hidden="true" className="tc-embers">
        {EMBERS.map(([x, y, d], i) => (
          <i key={i} style={{ left: x, top: y, animationDelay: `${d}s` }} />
        ))}
      </span>
      <span className={`tc-win ${tone}`}>{children}</span>
    </>
  );
}

export function BurnDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" className="absolute">
      <defs>
        <filter id="tc-burn" x="-6%" y="-6%" width="112%" height="112%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="4" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="20" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}

export default function TarotCard({ id, index, role, name, quote, en }) {
  const n = ROMAN[index + 1] ?? String(index + 1);
  return (
    <div className="tc">
      <input id={id} type="checkbox" data-flip {...ax(`Balik kartu ${role}: ${name}`, `Flip card ${en?.role ?? role}: ${name}`)} className="peer sr-only" />
      <div className="tc-inner">
        <label htmlFor={id} className="tc-face tc-front">
          <Frame tone="is-light">
            <span className="tc-num" aria-hidden="true">{n}</span>
            <svg viewBox="0 0 100 100" className="tc-emblem" aria-hidden="true">
              <circle cx="50" cy="50" r="49" fill="#eaf2ff" />
              {EMBLEMS[index % EMBLEMS.length]}
            </svg>
            <span className="tc-orn tc-o1" aria-hidden="true" />
            <span className="tc-orn tc-o2" aria-hidden="true" />
          </Frame>
          <span className="tc-cap">
            <b>
              <T id={role} en={en?.role ?? role} />
            </b>
            <small>{name}</small>
            <em>
              <T k="tc.read" />
            </em>
          </span>
        </label>

        <div className="tc-face tc-back">
          <Frame tone="is-dark">
            <span className="tc-num" aria-hidden="true">{n}</span>
            <span className="tc-role">
              <T id={role} en={en?.role ?? role} />
            </span>
            <blockquote>
              “<T id={quote} en={en?.quote ?? quote} />”
            </blockquote>
            <span className="tc-who">{name}</span>
          </Frame>
          <label htmlFor={id} className="tc-flipback">
            Balik
          </label>
        </div>
      </div>
    </div>
  );
}
