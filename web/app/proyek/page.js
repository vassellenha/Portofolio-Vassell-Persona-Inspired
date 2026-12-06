import { getSiteData } from "../../lib/api";
import ProjectList from "../../components/ProjectList";

export const revalidate = 60;
export const metadata = { title: "Proyek", description: "Daftar proyek & mission logs Vassell Enha Atthayya.", alternates: { canonical: "/proyek" } };

// Daftar proyek bergaya layar SOCIAL LINK > LIST P3R (lihat components/ProjectList.jsx)
export default async function Page() {
  const { heists } = await getSiteData();
  return (
    <main id="main" className="pl-page">
      <ProjectList heists={heists} />
    </main>
  );
}
