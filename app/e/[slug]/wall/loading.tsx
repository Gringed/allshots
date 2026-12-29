// Le mur est sombre : sans ce fichier, il hériterait du squelette clair de la page invité.
export default function Loading() {
  return <div className="fixed inset-0 bg-ink" />;
}
