// Suasana bawah air tipis (berkas cahaya + gelembung) untuk section biasa, sama dengan halaman proyek.
// Murni CSS, di belakang isi (section induk diberi kelas amb-host).
const B = [[5, 10, 0], [17, 7, 3], [29, 13, 6], [44, 8, 1.5], [58, 11, 4.5], [71, 7, 7.5], [83, 12, 2.5], [94, 9, 5.5]];
export default function Ambience() {
  return (
    <div className="amb" aria-hidden="true">
      <span className="amb-shafts">
        <i /><i /><i />
      </span>
      {B.map(([x, s, d], i) => (
        <i key={i} className="amb-b" style={{ left: `${x}%`, width: s, height: s, animationDelay: `${-d}s`, animationDuration: `${12 + (i % 4) * 3}s` }} />
      ))}
    </div>
  );
}
