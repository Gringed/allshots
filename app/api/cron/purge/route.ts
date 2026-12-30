import { fail, same } from "@/lib/auth";
import { store } from "@/lib/store";

// Appelée chaque jour par Vercel (voir vercel.json) : supprime ce qui a dépassé sa durée de conservation.
// Sans CRON_SECRET, la route refuse tout.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !same(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return fail(401, "Refusé.");
  let removed = 0;
  let failed = 0;
  for (const e of await store().expired(new Date().toISOString())) {
    try { await store().deleteEvent(e); removed++; } catch (x) { failed++; console.error(`purge ${e.slug}`, x); }
  }
  return Response.json({ removed, failed }, { status: failed ? 500 : 200 });
}
