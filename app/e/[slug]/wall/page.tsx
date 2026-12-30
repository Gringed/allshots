import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Wall } from "@/components/wall";
import { planOf, PLANS } from "@/lib/plans";
import { store } from "@/lib/store";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const e = await store().getEvent((await params).slug);
  if (!e) notFound();
  if (e.album) redirect(`/e/${e.slug}/album`);
  if (!planOf(e.plan).wall)
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-5 text-center">
        <h1 className="text-balance font-display text-5xl leading-none">Le mur en direct n&apos;est pas inclus.</h1>
        <p className="leading-relaxed text-mist">Il fait partie de la formule {PLANS.party.name}. Les photos restent visibles dans l&apos;album.</p>
        <Link href={`/e/${e.slug}/album`} className="btn btn-primary">Voir l&apos;album</Link>
      </main>
    );
  return <Wall slug={e.slug} name={e.name} closed={Boolean(e.closed)} />;
}
