import { promises as fs } from "fs";
import path from "path";
import { fail } from "@/lib/auth";
import { store, usesSupabase } from "@/lib/store";
import { localFile } from "@/lib/files-local";

// Sert les fichiers du disque, en mode local uniquement.
type Ctx = { params: Promise<{ path: string[] }> };
const OK = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/(thumb\.jpg|original\.(jpg|png|webp))$/;

async function file(c: Ctx) {
  if (usesSupabase()) return null;
  store(); // refuse de tourner en production sans LOCAL_STORE=1
  const p = (await c.params).path.join("/");
  return OK.test(p) ? localFile(p) : null;
}
export async function PUT(req: Request, c: Ctx) {
  const f = await file(c);
  if (!f) return fail(404, "Introuvable.");
  await fs.mkdir(path.dirname(f), { recursive: true });
  await fs.writeFile(f, Buffer.from(await req.arrayBuffer()));
  return new Response(null, { status: 200 });
}
export async function GET(_: Request, c: Ctx) {
  const f = await file(c);
  const data = f && (await fs.readFile(f).catch(() => null));
  if (!f || !data) return fail(404, "Introuvable.");
  const ext = path.extname(f).slice(1);
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": `image/${ext === "jpg" ? "jpeg" : ext}` },
  });
}
