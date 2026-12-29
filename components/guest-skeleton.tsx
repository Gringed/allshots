export function GuestGridSkeleton() {
  return (
    <ul aria-hidden className="grid grid-cols-3 gap-1.5">
      {Array.from({ length: 9 }, (_, i) => <li key={i} className="skeleton aspect-square rounded-control" />)}
    </ul>
  );
}

/** La silhouette de la page invité, pendant qu'elle arrive. */
export function GuestSkeleton() {
  return (
    <div role="status" className="mx-auto max-w-xl px-4 pt-4">
      <span className="sr-only">Chargement…</span>
      <div className="skeleton mx-auto h-9 w-32 rounded-control" />
      <div className="skeleton mx-auto mt-9 h-12 w-3/4 rounded-control" />
      <div className="skeleton mt-8 h-56 rounded-card" />
      <div className="skeleton mt-10 h-36 rounded-card" />
    </div>
  );
}
