import { getSiteData } from "../../lib/api";
import { Confidant } from "../../components/Sections";

export const revalidate = 60;
export const metadata = { title: "Referensi", description: "Testimoni relasi profesional Vassell Enha Atthayya.", alternates: { canonical: "/referensi" } };

export default async function Page() {
  const { confidants } = await getSiteData();
  return (
    <main id="main" className="sec-page">
      <Confidant confidants={confidants} />
    </main>
  );
}
