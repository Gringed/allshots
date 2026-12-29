import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { APP_NAME } from "@/lib/config";

export const metadata: Metadata = { title: `Page introuvable · ${APP_NAME}` };

// Adresse inconnue, ou événement et album supprimés : un tirage qui ne se développe jamais tout à fait.
export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col items-center px-5 pb-10 pt-4 text-center">
      <header>
        <Logo />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center py-10">
        <div aria-hidden className="pop rounded-card bg-cream p-3 pb-2 shadow-[0_30px_60px_-28px_rgb(28_19_48/0.5)] ring-1 ring-ink/10">
          <div className="grid h-52 w-52 place-items-center overflow-hidden rounded-control bg-[radial-gradient(circle_at_30%_25%,#4a3580,#160e27_70%)] sm:h-60 sm:w-60">
            <span className="develop font-display text-8xl leading-none text-lilac">404</span>
          </div>
          <p className="py-2 font-display text-2xl italic text-mist">jamais développée</p>
        </div>

        <h1 className="rise mt-10 text-balance font-display text-5xl leading-[0.95] sm:text-6xl">
          Cette page n&apos;est pas <em className="text-iris">sur la pellicule.</em>
        </h1>
        <p className="rise mt-4 max-w-sm text-pretty leading-relaxed text-mist">
          Le lien est peut-être incomplet, ou l&apos;événement (ou l&apos;album) a été supprimé. Vérifie l&apos;adresse, ou repars de l&apos;accueil.
        </p>
        <div className="rise mt-8 p-1.5">
          <Link href="/" className="btn btn-primary">
            <span aria-hidden className="aperture" />
            Retour à l&apos;accueil
          </Link>
        </div>
      </main>
    </div>
  );
}
