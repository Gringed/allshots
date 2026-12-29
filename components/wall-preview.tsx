import { Qr } from "./qr";

// Illustration du mur : des « photos » dessinées en lumières de soirée, sans image externe.
const light = (x: number, y: number, color: string, size: number) =>
  `radial-gradient(circle at ${x}% ${y}%, ${color} 0, ${color} ${size * 0.45}%, transparent ${size}%)`;

const SHOTS = [
  {
    area: "col-span-4 row-span-4",
    bg: [light(22, 28, "#ffd9a8cc", 16), light(74, 18, "#ff8f6b99", 20), light(62, 66, "#b79bffcc", 34), light(12, 82, "#ff5f7e88", 36),
      "linear-gradient(160deg,#3a1d5c,#7a2f66 55%,#e2734f)"],
  },
  {
    area: "col-span-2 row-span-2",
    bg: [light(70, 35, "#fff1c9dd", 18), light(25, 70, "#8ee3ffaa", 30), "linear-gradient(200deg,#4b3bb0,#1f1650)"],
  },
  {
    area: "col-span-2 row-span-2",
    bg: [light(30, 30, "#ffe3b0cc", 22), light(80, 75, "#ff7a9caa", 38), "linear-gradient(140deg,#c4553f,#5c2350)"],
  },
];

export function WallPreview() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-xl pb-10 pl-4 sm:pl-10">
      <div className="rounded-card bg-night p-3 shadow-[0_40px_80px_-30px_rgb(28_19_48/0.55)]">
        <div className="grid aspect-[4/3] grid-cols-6 grid-rows-4 gap-2">
          {SHOTS.map((s, i) => (
            <div key={i} className={`${s.area} relative overflow-hidden rounded-control`} style={{ backgroundImage: s.bg.join(",") }}>
              {i === 0 && (
                <span className="absolute left-3 top-3 rounded-tag bg-lilac px-3 py-1 text-xs font-bold text-ink">Camille</span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="absolute bottom-0 left-0 w-32 -rotate-3 rounded-card border border-ink/10 bg-cream p-3 shadow-xl sm:w-40">
        <Qr path="/surprise" className="aspect-square w-full" />
        <p className="pt-1 text-center font-display text-lg italic leading-tight">Ose scanner</p>
      </div>
      <div className="absolute -top-4 right-3 flex items-center gap-2 rounded-control border border-ink/10 bg-cream py-2 pl-3 pr-4 text-xs font-semibold shadow-lg sm:-right-3">
        <span className="h-2 w-2 rounded-full bg-flash" />
        En direct
      </div>
    </div>
  );
}
