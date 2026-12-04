import { getSiteData } from "../../lib/api";
import { Contact } from "../../components/Sections";

export const revalidate = 60;
export const metadata = { title: "Kontak", description: "Hubungi Vassell Enha Atthayya.", alternates: { canonical: "/kontak" } };

export default async function Page() {
  const { profile } = await getSiteData();
  return (
    <main id="main" className="sec-page">
      <Contact profile={profile} />
    </main>
  );
}
