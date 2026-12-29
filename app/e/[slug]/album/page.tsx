import { notFound } from "next/navigation";
import { GuestAlbum } from "@/components/guest-album";
import { store } from "@/lib/store";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const e = await store().getEvent((await params).slug);
  if (!e) notFound();
  return <GuestAlbum slug={e.slug} name={e.name} closed={Boolean(e.closed)} album={Boolean(e.album)} />;
}
