import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { Files } from "./store";

// Les fichiers sur le disque, pour essayer l'appli sans R2. Jamais pour la prod.
export const localFile = (p: string) => path.join(/*turbopackIgnore: true*/ process.cwd(), ".data", "files", p);

export const localFiles: Files = {
  uploadUrl: async (p) => `/api/local/${p}`,
  viewUrls: async (ps) => ps.map((p) => `/api/local/${p}`),
  async list(prefix) {
    const names = await fs.readdir(localFile(prefix)).catch((): string[] => []);
    return Promise.all(names.map(async (n) => ({ key: prefix + n, size: (await fs.stat(localFile(prefix + n))).size })));
  },
  remove: (prefix) => fs.rm(localFile(prefix), { recursive: true, force: true }),
};
