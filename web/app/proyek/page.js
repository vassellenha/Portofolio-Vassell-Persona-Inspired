import { getSiteData } from "../../lib/api";
import { Heists } from "../../components/Sections";

export const revalidate = 60;
export const metadata = { title: "Proyek", description: "Daftar proyek & mission logs Vassell Enha Atthayya.", alternates: { canonical: "/proyek" } };

export default async function Page() {
  const { heists } = await getSiteData();
  return (
    <main id="main" className="sec-page">
      <Heists heists={heists} />
    </main>
  );
}
