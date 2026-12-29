import { fail, isAdmin } from "@/lib/auth";
import { store } from "@/lib/store";

type Ctx = { params: Promise<{ slug: string }> };

export async function DELETE(req: Request, { params }: Ctx) {
  const e = await store().getEvent((await params).slug);
  if (!e) return fail(404, "Événement introuvable.");
  if (!isAdmin(req, e)) return fail(403, "Accès refusé.");
  await store().deleteEvent(e);
  return Response.json({ ok: true });
}
