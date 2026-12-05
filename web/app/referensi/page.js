import { getSiteData } from "../../lib/api";
import { Confidant } from "../../components/Sections";

export const revalidate = 60;
export const metadata = { title: "Referensi", description: "Social Link Vassell Enha Atthayya: teman seperjuangan dan portofolio mereka.", alternates: { canonical: "/referensi" } };

export default async function Page() {
  const { confidants } = await getSiteData();
  return (
    <main id="main" className="sec-page">
      <Confidant confidants={confidants} />
    </main>
  );
}
