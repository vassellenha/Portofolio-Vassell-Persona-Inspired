// Kartu arcana bergaya P3 Reload (desain sendiri, bukan aset Atlus): bingkai perak berukir, kaca patri ungu-biru
// dengan sinar dari tengah, lambang arcana di medali, dan tab angka Romawi di bawah.
const S = { fill: "none", stroke: "#1a1060", strokeLinecap: "round", strokeLinejoin: "round" };

// Lambang orisinal per arcana (sederhana, dibaca dari jauh)
const EMB = {
  Hierophant: (
    <g>
      <path d="M50 20v58M36 34h28M40 48h20M44 62h12" {...S} strokeWidth="6" />
      <circle cx="50" cy="20" r="6" fill="#f7efc8" stroke="#1a1060" strokeWidth="3" />
    </g>
  ),
  Emperor: (
    <g>
      <path d="M22 66l6-34 14 16 8-22 8 22 14-16 6 34z" fill="#f7efc8" stroke="#1a1060" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M24 74h52" {...S} strokeWidth="6" />
    </g>
  ),
  Priestess: (
    <g>
      <path d="M62 18a32 32 0 1 0 0 64a26 26 0 1 1 0-64z" fill="#f7efc8" stroke="#1a1060" strokeWidth="3" />
      <path d="M60 50h18M69 41v18" {...S} strokeWidth="4" />
    </g>
  ),
  Magician: (
    <g>
      <path d="M26 50c8-14 16-14 24 0s16 14 24 0c-8-14-16-14-24 0s-16 14-24 0z" fill="#f7efc8" stroke="#1a1060" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M50 18v10M50 72v10" {...S} strokeWidth="5" />
    </g>
  ),
  Chariot: (
    <g>
      <circle cx="50" cy="50" r="24" fill="#f7efc8" stroke="#1a1060" strokeWidth="3.5" />
      <path d="M50 26v48M26 50h48M33 33l34 34M67 33L33 67" {...S} strokeWidth="3.5" />
      <circle cx="50" cy="50" r="6" fill="#1a1060" />
    </g>
  ),
};
const STAR = <path d="M50 16l8 24h25l-20 15 8 25-21-15-21 15 8-25-20-15h25z" fill="#f7efc8" stroke="#1a1060" strokeWidth="3" strokeLinejoin="round" />;

export default function ArcanaCard({ arcana, no, className = "" }) {
  return (
    <span className={`arc ${className}`} aria-hidden="true">
      <span className="arc-glass">
        <svg className="arc-emb" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="46" fill="#f4e27a" stroke="#1a1060" strokeWidth="3" />
          <circle cx="50" cy="50" r="38" fill="#8fb63a" stroke="#1a1060" strokeWidth="2" />
          {EMB[arcana] ?? STAR}
        </svg>
        <span className="arc-tab">{no}</span>
      </span>
    </span>
  );
}
