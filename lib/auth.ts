import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import type { Ev } from "./store";

export const token = (bytes: number) => randomBytes(bytes).toString("base64url");
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export function same(a: string, b: string) {
  return timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
}
export function isAdmin(req: Request, e: Ev) {
  const key = req.headers.get("x-admin-key");
  return Boolean(key) && same(hash(key!), e.admin_hash);
}
export const fail = (status: number, error: string) => Response.json({ error }, { status });
