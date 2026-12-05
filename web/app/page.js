import { getSiteData } from "../lib/api";
import { Hero, Profile, Skills } from "../components/Sections";

// ISR: halaman dibangun statis lalu disegarkan di server tiap 60 detik.
// Beranda cukup sampai Skills (mission logs); Proyek, Referensi, Playground, Kontak punya halaman sendiri.
export const revalidate = 60;

export default async function Page() {
  const { profile, heists } = await getSiteData();

  return (
    <main id="main">
      <Hero profile={profile} />
      <Profile profile={profile} />
      <Skills profile={profile} heists={heists} />
    </main>
  );
}
