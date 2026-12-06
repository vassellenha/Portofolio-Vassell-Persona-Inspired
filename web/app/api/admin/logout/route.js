import { cookies } from "next/headers";
import { COOKIE, cookieOptions } from "../../../../lib/admin/auth";

export async function POST() {
  (await cookies()).set(COOKIE, "", cookieOptions(0));
  return Response.json({ ok: true });
}
