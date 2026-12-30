import { promises as fs } from "fs";
import path from "path";
import { fail } from "@/lib/auth";
import { store, usesSupabase } from "@/lib/store";
import { localFile } from "@/lib/files-local";

// Sert les fichiers du disque, en mode local uniquement.
type Ctx = { params: Promise<{ path: string[] }> };
const OK = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/(thumb\.jpg|original\.(jpg|png|webp|mp4|mov|webm))$/;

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
export async function GET(req: Request, c: Ctx) {
  const f = await file(c);
  const data = f && (await fs.readFile(f).catch(() => null));
  if (!f || !data) return fail(404, "Introuvable.");
  const ext = path.extname(f).slice(1);
  const type = ["mp4", "mov", "webm"].includes(ext) ? `video/${ext === "webm" ? "webm" : "mp4"}` : `image/${ext === "jpg" ? "jpeg" : ext}`;
  // Safari et la barre de lecture demandent les vidéos par morceaux.
  const range = req.headers.get("range")?.match(/^bytes=(\d+)-(\d*)$/);
  if (range) {
    const from = Number(range[1]);
    const to = Math.min(range[2] ? Number(range[2]) : data.length - 1, data.length - 1);
    if (from <= to)
      return new Response(new Uint8Array(data.subarray(from, to + 1)), {
        status: 206,
        headers: { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Range": `bytes ${from}-${to}/${data.length}` },
      });
  }
  return new Response(new Uint8Array(data), { headers: { "Content-Type": type, "Accept-Ranges": "bytes" } });
}
