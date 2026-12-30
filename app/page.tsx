import { Logo } from "@/components/logo";
import { CreateForm } from "@/components/create-form";
import { MyEvents, MyEventsLink } from "@/components/my-events";
import { WallPreview } from "@/components/wall-preview";
import { APP_NAME, MAX_FILE_MB, MAX_VIDEO_MB, MAX_VIDEO_SECONDS } from "@/lib/config";

// Rendu à chaque visite : CREATE_CODE est lu sur le serveur en service, pas au build.
export const dynamic = "force-dynamic";

const STEPS = [
  ["Crée ton événement", "Un nom suffit. Tu reçois ton lien organisateur et un QR code pour tes invités."],
  ["Montre le QR code", "Tes invités le scannent et envoient leurs photos depuis leur navigateur."],
  ["Profite du mur", "Les photos apparaissent en direct sur grand écran. Ensuite, tu télécharges tout."],
];

const PERKS = [
  ["Rien à installer", "Pas d'application, pas de compte. Ni pour toi, ni pour tes invités."],
  ["Les originaux", "Tu récupères les fichiers d'origine en un seul zip, pas des captures compressées."],
  ["Tu gardes la main", "Une photo gênante ? Masque-la : elle disparaît du mur et de la galerie."],
  ["Effaçable", "Tu peux supprimer l'événement et toutes ses photos, définitivement."],
];

const FAQ = [
  ["Qui peut voir les photos ?", "Toutes les personnes qui ont le lien invité ou scannent le QR code. Depuis l'album, elles peuvent aussi télécharger les originaux."],
  ["Et si je veux juste montrer mes photos ?", "Crée un album : toi seul y ajoutes des photos, et ceux qui ont le lien les regardent et les téléchargent."],
  ["Quels fichiers sont acceptés ?", `Les photos JPEG, PNG et WebP jusqu'à ${MAX_FILE_MB} Mo, et les vidéos de ${MAX_VIDEO_SECONDS / 60} minutes et ${MAX_VIDEO_MB} Mo maximum.`],
  ["Et si je perds mon lien organisateur ?", "Il n'y a pas de compte pour le retrouver. Tes événements restent listés dans le navigateur qui les a créés, mais garde aussi une copie du lien."],
];

export default function Page() {
  return (
    <div className="overflow-x-clip">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-4">
          <a href="#comment" className="btn hidden text-sm sm:inline-flex">
            Comment ça marche
          </a>
          <MyEventsLink />
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-16 px-5 pb-24 pt-8 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pt-16">
          <div id="creer" className="rise flex scroll-mt-8 flex-col gap-8">
            <div className="flex flex-col gap-5">
              <h1 className="text-balance font-display text-6xl leading-[0.95] sm:text-7xl">
                Toutes les photos de tout le monde, <em className="text-iris">enfin réunies.</em>
              </h1>
              <p className="text-sm font-semibold text-iris">Mariage · Anniversaire · Voyage · Soirée · Séminaire</p>
              <p className="max-w-md text-lg leading-relaxed text-mist">
                Tes invités scannent un QR code, leurs photos s&apos;affichent en direct sur grand écran, et tu repars avec tout.
              </p>
            </div>
            <div className="flex max-w-md flex-col gap-3">
              <CreateForm needsCode={Boolean(process.env.CREATE_CODE)} />
              <p className="text-center text-sm text-mist">Sans compte · Sans application</p>
            </div>
          </div>
          <div className="rise [animation-delay:120ms]">
            <WallPreview />
          </div>
        </section>

        <MyEvents />

        <section id="comment" className="mx-auto max-w-6xl scroll-mt-8 px-5 pb-24 sm:px-8">
          <h2 className="max-w-lg text-balance font-display text-4xl sm:text-5xl">Prêt avant le premier invité.</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="border-t border-ink/15 pt-5">
                <span aria-hidden className="font-display text-5xl italic text-iris">{i + 1}</span>
                <h3 className="mt-3 text-xl font-bold">{title}</h3>
                <p className="mt-2 leading-relaxed text-mist">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="on-dark bg-night text-paper">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
            <h2 className="text-balance font-display text-4xl sm:text-5xl">
              Profite d&apos;abord. <em className="text-lilac">Le tri, plus tard.</em>
            </h2>
            <dl className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
              {PERKS.map(([title, text]) => (
                <div key={title}>
                  <dt className="text-lg font-bold text-lilac">{title}</dt>
                  <dd className="mt-2 leading-relaxed text-paper/75">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-24 sm:px-8">
          <h2 className="text-center font-display text-4xl sm:text-5xl">Les questions qu&apos;on se pose</h2>
          <div className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden className="text-2xl font-normal text-iris transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-6 pr-10 leading-relaxed text-mist">{a}</p>
              </details>
            ))}
          </div>
          <div className="mt-14 text-center">
            <a href="#creer" className="btn btn-primary px-8">
              <span aria-hidden className="aperture" />
              Créer mon événement
            </a>
          </div>
        </section>
      </main>

      <footer className="flex justify-center border-t border-ink/10 py-8">
        <Logo />
      </footer>
    </div>
  );
}
