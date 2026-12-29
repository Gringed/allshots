import { randomUUID } from "crypto";
import { fail, hash, same, token } from "@/lib/auth";
import { store } from "@/lib/store";

// Création d'une soirée. La clé organisateur n'est renvoyée qu'ici : on ne garde que son empreinte.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const code = process.env.CREATE_CODE;
  if (code && !same(String(body?.code ?? ""), code)) return fail(403, "Code de création invalide.");
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 60) : "";
  if (!name) return fail(400, "Donne un nom à la soirée.");

  const slug = token(6);
  const key = token(24);
  await store().createEvent({ id: randomUUID(), slug, name, admin_hash: hash(key) });
  return Response.json({ slug, key });
}
