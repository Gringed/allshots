import "server-only";
import { AwsClient } from "aws4fetch";
import type { Files } from "./store";

// Les fichiers dans un bucket Cloudflare R2 privé. Le navigateur envoie et lit directement, avec des adresses signées.
export const usesR2 = () =>
  Boolean(process.env.R2_ENDPOINT && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_BUCKET);

let client: AwsClient | undefined;
const aws = () =>
  (client ??= new AwsClient({
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    service: "s3",
    region: "auto",
  }));
// « origin » : l'adresse copiée depuis les réglages du bucket se termine parfois par son nom.
const bucket = () => `${new URL(process.env.R2_ENDPOINT!).origin}/${process.env.R2_BUCKET}`;

async function sign(path: string, seconds: number, init: RequestInit, datetime?: string) {
  const url = new URL(`${bucket()}/${path}`);
  url.searchParams.set("X-Amz-Expires", String(seconds));
  const signed = await aws().sign(url.toString(), { ...init, aws: { signQuery: true, allHeaders: true, datetime } });
  return signed.url;
}

/** Les fichiers rangés sous un dossier, avec leur taille. */
async function list(prefix: string) {
  const out: { key: string; size: number }[] = [];
  let token = "";
  do {
    const url = new URL(bucket());
    url.searchParams.set("list-type", "2");
    url.searchParams.set("prefix", prefix);
    if (token) url.searchParams.set("continuation-token", token);
    const r = await aws().fetch(url.toString());
    if (!r.ok) throw new Error(`R2 : liste refusée (${r.status})`);
    const xml = await r.text();
    for (const [, item] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g))
      out.push({ key: item.match(/<Key>(.*?)<\/Key>/)![1], size: Number(item.match(/<Size>(\d+)<\/Size>/)![1]) });
    token = xml.match(/<NextContinuationToken>(.*?)<\/NextContinuationToken>/)?.[1] ?? "";
  } while (token);
  return out;
}

export const r2Files: Files = {
  // La taille annoncée fait partie de la signature : un fichier d'une autre taille est refusé.
  uploadUrl: (path, size) =>
    sign(path, 3600, { method: "PUT", headers: size ? { "content-length": String(size) } : {} }),
  viewUrls(paths) {
    // Date arrondie à l'heure : l'adresse reste la même d'un rafraîchissement à l'autre, le navigateur garde l'image.
    const hour = new Date().toISOString().slice(0, 13).replace(/[-:]/g, "") + "0000Z";
    return Promise.all(paths.map((p) => sign(p, 7 * 3600, { method: "GET" }, hour)));
  },
  list,
  async remove(prefix) {
    const keys = (await list(prefix)).map((f) => f.key);
    for (let i = 0; i < keys.length; i += 20)
      await Promise.all(
        keys.slice(i, i + 20).map(async (key) => {
          const r = await aws().fetch(`${bucket()}/${key}`, { method: "DELETE" });
          if (!r.ok && r.status !== 404) throw new Error(`R2 : suppression refusée (${r.status})`);
        }),
      );
  },
};
