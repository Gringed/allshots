import { notFound, redirect } from "next/navigation";
import { Guest } from "@/components/guest";
import { planOf } from "@/lib/plans";
import { store } from "@/lib/store";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const e = await store().getEvent((await params).slug);
  if (!e) notFound();
  if (e.album) redirect(`/e/${e.slug}/album`);
  return <Guest slug={e.slug} name={e.name} closed={Boolean(e.closed)} wall={planOf(e.plan).wall} />;
}
