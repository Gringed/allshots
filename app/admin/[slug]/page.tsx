import { notFound } from "next/navigation";
import { Admin } from "@/components/admin";
import { store } from "@/lib/store";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const e = await store().getEvent((await params).slug);
  if (!e) notFound();
  return <Admin slug={e.slug} name={e.name} album={Boolean(e.album)} plan={e.plan ?? null} expiresAt={e.expires_at ?? null} />;
}
