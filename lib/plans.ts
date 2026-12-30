export type PlanId = "free" | "essential" | "party";
export type Plan = {
  name: string;
  price: number;
  maxFiles: number;
  maxBytes: number;
  days: number; // durée de conservation, puis tout est supprimé
  originals: boolean; // zip des fichiers d'origine (sinon, photos réduites)
  wall: boolean; // mur en direct
};

const GB = 1024 ** 3;
export const PLANS: Record<PlanId, Plan> = {
  free: { name: "Découverte", price: 0, maxFiles: 200, maxBytes: 2 * GB, days: 30, originals: false, wall: false },
  essential: { name: "Essentiel", price: 24.99, maxFiles: Infinity, maxBytes: 40 * GB, days: 180, originals: true, wall: false },
  party: { name: "Célébration", price: 49.99, maxFiles: Infinity, maxBytes: 100 * GB, days: 365, originals: true, wall: true },
};

/** Les événements créés avant les offres n'en ont pas : aucune limite, et ils n'expirent jamais. */
const LEGACY: Plan = { ...PLANS.party, name: "", days: 0 };
export const planOf = (id?: string | null): Plan => PLANS[id as PlanId] ?? LEGACY;

/** L'offre donnée à la création. Tant que le paiement n'existe pas : tout. Mettre DEFAULT_PLAN=free ensuite. */
export const newPlan = (): PlanId => (Object.hasOwn(PLANS, process.env.DEFAULT_PLAN ?? "") ? (process.env.DEFAULT_PLAN as PlanId) : "party");
