// Logo "VEA." piksel (tanpa latar). Huruf ikut warna teks (currentColor): navy di mode terang, putih di mode gelap.
// Titik cyan tetap. Bentuk diambil dari desain logo Vassell.
export default function Logo({ className = "", title = "VEA" }) {
  return (
    <svg viewBox="0 0 539 165" className={className} role="img" aria-label={title} shapeRendering="crispEdges">
      <path fill="currentColor" d="M384 1h84v25h-84zM183 1h145v27h-145zM354 26h141v4h-141zM465 30h30v1h-30zM354 30h31v1h-31zM1 1h24v65h-24zM138 1h26v65h-26zM117 66h47v1h-47zM183 28h31v41h-31zM1 66h46v10h-46zM116 67h48v9h-48zM466 31h29v45h-29zM465 76h30v1h-30zM116 76h27v1h-27zM354 31h30v46h-30zM183 69h130v28h-130zM21 76h26v23h-26zM116 77h26v22h-26zM21 99h47v1h-47zM354 77h141v27h-141zM465 104h30v1h-30zM354 104h31v1h-31zM95 99h47v10h-47zM21 100h48v9h-48zM95 109h26v1h-26zM95 110h25v22h-25zM94 132h26v1h-26zM43 109h26v24h-26zM183 97h31v41h-31zM43 133h77v10h-77zM69 143h26v21h-26zM354 105h30v59h-30zM183 138h145v26h-145zM466 105h29v59h-29z" />
      <rect x="511" y="135" width="28" height="30" fill="#00b7e3" />
    </svg>
  );
}
