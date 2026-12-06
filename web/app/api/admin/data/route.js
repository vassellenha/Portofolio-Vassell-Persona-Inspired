import { guard } from "../../../../lib/admin/auth";
import { readAll, storageMode } from "../../../../lib/admin/store";

// Semua data yang bisa diubah di panel admin + mode penyimpanan aktif.
export async function GET(req) {
  const deny = guard(req);
  if (deny) return deny;
  const data = await readAll();
  return Response.json({ mode: storageMode(), repo: process.env.GITHUB_REPO || null, data }, { headers: { "Cache-Control": "no-store" } });
}
