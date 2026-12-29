import { Logo } from "@/components/logo";
import Link from "next/link";
import { APP_NAME } from "@/lib/config";

// L'easter egg du QR code de l'accueil. Tout marche sans JavaScript.
export const dynamic = "force-dynamic";

const ROLES = [
  ["🧀", "Gardien du buffet", "Personne ne t'a rien demandé. Et pourtant, tu veilles."],
  ["🎤", "Discours non prévu", "« Juste deux mots. » C'était il y a vingt minutes."],
  ["🐕", "Ami du chien de la famille", "Vous avez beaucoup échangé. Il garde tout pour lui."],
  ["📸", "Photographe aux 47 flous", "La 48e sera la bonne. On y croit."],
  ["🚪", "Parti à l'anglaise", "On te cherche encore. Ta veste aussi."],
  ["🍰", "Négociateur de la dernière part", "« Quelqu'un la veut ? » Tu l'avais déjà dans la main."],
  ["🕺", "Pionnier de la piste", "Le premier à danser. Longtemps le seul."],
  ["🗺️", "Guide autoproclamé", "« C'est par là, j'en suis sûr. » Ce n'était pas par là."],
  ["🔌", "Chasseur de prise", "3 % de batterie, et un regard que rien n'arrête."],
];

const CONFETTI = ["#cdb8ff", "#ff4d2e", "#fff1c9", "#8ee3ff", "#ff7a9c"];

export default function Page() {
  const [icon, role, line] = ROLES[Math.floor(Math.random() * ROLES.length)];
  return (
    <main className="on-dark relative flex min-h-dvh flex-col items-center justify-center gap-8 overflow-hidden bg-night px-5 py-12 text-center text-paper">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {Array.from({ length: 36 }, (_, i) => (
          <span key={i} className="confetti absolute -top-4 h-3 w-1.5 rounded-sm"
            style={{ left: `${(i * 37) % 100}%`, background: CONFETTI[i % CONFETTI.length], animationDelay: `${(i % 12) * 0.35}s`, animationDuration: `${3.5 + (i % 5) * 0.6}s` }} />
        ))}
      </div>

      <Logo className="relative" />

      <div className="rise flex flex-col gap-3">
        <h1 className="text-balance font-display text-5xl leading-none sm:text-6xl">
          Tu as scanné <em className="text-lilac">la déco.</em>
        </h1>
        <p className="text-paper/75">Bravo pour la curiosité. Voici ton rôle au prochain événement :</p>
      </div>

      <div className="pop w-full max-w-xs -rotate-2 rounded-lg bg-cream p-4 pb-6 text-ink shadow-2xl">
        <div aria-hidden className="grid aspect-square place-items-center rounded bg-[linear-gradient(160deg,#3a1d5c,#7a2f66_55%,#e2734f)] text-8xl">
          {icon}
        </div>
        <p className="mt-4 text-balance font-display text-3xl italic leading-tight">{role}</p>
        <p className="mt-2 text-sm text-mist">{line}</p>
      </div>

      <div className="relative flex flex-col items-center gap-3">
        {/* Un simple <a> : recharger la page retire un rôle au sort. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/surprise" className="btn btn-primary px-7">
          <span aria-hidden className="aperture" />
          Je conteste, rejouer
        </a>
        <Link href="/" className="flex min-h-11 items-center px-3 text-sm font-semibold">
          <span className="link-line link-rest">Créer mon événement avec {APP_NAME}</span>
        </Link>
      </div>
    </main>
  );
}
