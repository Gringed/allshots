import { GuestGridSkeleton } from "@/components/guest-skeleton";

export default function Loading() {
  return (
    <div role="status" className="mx-auto max-w-7xl px-4 pt-4 lg:px-8">
      <span className="sr-only">Chargement…</span>
      <div className="skeleton h-9 w-32 rounded-control" />
      <div className="skeleton mb-8 mt-8 h-14 w-2/3 max-w-md rounded-control" />
      <GuestGridSkeleton />
    </div>
  );
}
