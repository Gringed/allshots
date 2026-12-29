export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul aria-hidden className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => <li key={i} className="skeleton aspect-square rounded-control" />)}
    </ul>
  );
}

/** La silhouette de la page organisateur, pendant qu'elle arrive. */
export function AdminSkeleton() {
  return (
    <div role="status" className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
      <span className="sr-only">Chargement…</span>
      <div className="skeleton h-9 w-36 rounded-control" />
      <div className="skeleton mt-10 h-14 w-full max-w-md rounded-control" />
      <div className="skeleton mt-4 h-5 w-48 rounded-tag" />
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="order-2 lg:order-1"><GridSkeleton /></div>
        <div className="skeleton order-1 h-96 rounded-card lg:order-2" />
      </div>
    </div>
  );
}
