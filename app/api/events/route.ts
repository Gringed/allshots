import { randomUUID } from "crypto";
import { fail, hash, same, token } from "@/lib/auth";
import { MAX_NAME_LENGTH } from "@/lib/config";
import { store } from "@/lib/store";

// Création d'un événement ou d'un album. La clé organisateur n'est renvoyée qu'ici : on ne garde que son empreinte.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const code = process.env.CREATE_CODE;
  if (code && !same(String(body?.code ?? ""), code)) return fail(403, "Code de création invalide.");
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, MAX_NAME_LENGTH) : "";
  if (!name) return fail(400, "Il faut un nom.");

  const slug = token(6);
  const key = token(24);
  await store().createEvent({ id: randomUUID(), slug, name, admin_hash: hash(key), album: body.album === true });
  return Response.json({ slug, key });
}
