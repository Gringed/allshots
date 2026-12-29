import Link from "next/link";
import { APP_NAME } from "@/lib/config";

// L'objectif qui remplace le « o » : l'ouverture de l'anneau est centrée sur le voyant, à égale distance des deux bouts.
function Lens() {
  return (
    <svg viewBox="-20 -20 40 40" aria-hidden className="lens mx-[0.02em] inline-block h-[0.5em] w-[0.5em] overflow-visible">
      <path d="M16.18 -1.99A16.3 16.3 0 1 1 1.99 -16.18" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      <circle cx="11.53" cy="-11.53" r="4.8" fill="#ff8f6b" />
      <circle r="5.5" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  const i = APP_NAME.indexOf("o");
  return (
    <Link href="/" aria-label={APP_NAME} className={`inline-flex min-h-11 items-center font-display text-[2.75rem] leading-none ${className}`}>
      <span aria-hidden className="whitespace-nowrap">
        {i < 0 ? APP_NAME : <>{APP_NAME.slice(0, i)}<Lens />{APP_NAME.slice(i + 1)}</>}
      </span>
    </Link>
  );
}
