import { cookies } from "next/headers";
import { COOKIE, isValidToken } from "../../lib/admin/auth";
import AdminLogin from "../../components/admin/AdminLogin";
import AdminApp from "../../components/admin/AdminApp";

// Panel admin: tidak diindeks mesin pencari, selalu dirender per permintaan (cek sesi di server).
export const metadata = { title: "Command Room", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const ok = isValidToken((await cookies()).get(COOKIE)?.value);
  return ok ? <AdminApp /> : <AdminLogin />;
}
