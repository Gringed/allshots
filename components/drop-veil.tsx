/** Le voile affiché pendant qu'on survole la page avec des fichiers. */
export function DropVeil() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-3 z-30 grid place-items-center rounded-card border-2 border-dashed border-iris bg-paper/90 p-4 text-center">
      <p className="font-display text-5xl">Lâche tes fichiers ici.</p>
    </div>
  );
}
