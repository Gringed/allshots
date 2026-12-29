/** Mosaïque « sur mesure » : chaque photo garde ses vraies proportions, elle est seulement réduite ou agrandie.
 *
 *  On essaie les découpages possibles de l'écran (côte à côte ou l'un sur l'autre) et on retient celui qui
 *  le remplit le mieux, avec le plus de photos possible. Le vide éventuel reste autour de la mosaïque. */
export type Shot = { ratio: number; width: number };
export type Box = { x: number; y: number; w: number; h: number }; // en pixels

export const MAX_TILES = 7;
const MISSING = 0.5; // coût d'une photo non affichée (≈ 17 % de vide en plus)

type Node = { r: number; i: number } | { r: number; side: boolean; a: Node; b: Node };

// Tous les découpages des photos i à j, dans l'ordre : la première reste en haut à gauche.
function trees(r: number[], i: number, j: number): Node[] {
  if (i === j) return [{ r: r[i], i }];
  const out: Node[] = [];
  for (let k = i; k < j; k++)
    for (const a of trees(r, i, k))
      for (const b of trees(r, k + 1, j)) {
        out.push({ side: true, a, b, r: a.r + b.r }); // côte à côte : même hauteur
        out.push({ side: false, a, b, r: 1 / (1 / a.r + 1 / b.r) }); // empilés : même largeur
      }
  return out;
}

function place(n: Node, x: number, y: number, w: number, h: number, out: Box[]) {
  if ("i" in n) { out[n.i] = { x, y, w, h }; return; }
  if (n.side) {
    const wa = (w * n.a.r) / n.r;
    place(n.a, x, y, wa, h, out);
    place(n.b, x + wa, y, w - wa, h, out);
  } else {
    const ha = (h * n.r) / n.a.r;
    place(n.a, x, y, w, ha, out);
    place(n.b, x, y + ha, w, h - ha, out);
  }
}

// Les façons d'ordonner les photos qui suivent la première (limité : au-delà, trop de calculs pour peu de gain).
function orders(n: number): number[][] {
  const rest = Array.from({ length: n - 1 }, (_, i) => i + 1);
  const mix = (l: number[]): number[][] => (l.length < 2 ? [l] : l.flatMap((v) => mix(l.filter((x) => x !== v)).map((t) => [v, ...t])));
  return (n <= 4 ? mix(rest) : [rest, [...rest].reverse()]).map((o) => [0, ...o]);
}

/** Les cases des premières photos de la liste : il peut y en avoir moins que de photos. */
export function mosaic(shots: Shot[], W: number, H: number): Box[] {
  if (!shots.length || W <= 0 || H <= 0) return [];
  let best = arrange(shots, W, H);
  // Jusqu'à 3 photos, on les montre toutes, même s'il reste du vide autour.
  for (let n = shots.length - 1; n >= Math.max(3, shots.length - 3); n--) {
    const other = arrange(shots.slice(0, n), W, H);
    // Montrer tout le monde passe avant de remplir : on n'en retire une que si le vide deviendrait énorme.
    if (other.score + (shots.length - n) * MISSING < best.score) best = { boxes: other.boxes, score: other.score + (shots.length - n) * MISSING };
  }
  return best.boxes;
}

function arrange(shots: Shot[], W: number, H: number): { boxes: Box[]; score: number } {
  const ratios = shots.map((s) => s.ratio);
  let best: Box[] = [];
  let bestScore = Infinity;
  for (const order of orders(shots.length))
  for (const tree of trees(order.map((i) => ratios[i]), 0, shots.length - 1)) {
    const w = Math.min(W, H * tree.r);
    const h = w / tree.r;
    const boxes: Box[] = [];
    place(tree, (W - w) / 2, (H - h) / 2, w, h, boxes);
    // Remet les cases dans l'ordre des photos reçues.
    const sorted: Box[] = [];
    order.forEach((photo, slot) => { sorted[photo] = boxes[slot]; });

    const areas = sorted.map((b) => (b.w * b.h) / (W * H));
    const empty = 1 - (w * h) / (W * H);
    const hero = shots.length > 2 ? Math.max(0, 1.5 * Math.max(...areas.slice(1)) - areas[0]) : 0;
    const tiny = Math.max(0, 0.05 - Math.min(...areas));
    // Une petite image très agrandie devient floue.
    const blur = sorted.reduce((t, b, i) => t + Math.max(0, b.w / shots[i].width - 1.5), 0);
    const score = empty * 3 + hero * 3 + tiny * 12 + blur * 0.4;
    if (score < bestScore) { bestScore = score; best = sorted; }
  }
  return { boxes: best, score: bestScore };
}
