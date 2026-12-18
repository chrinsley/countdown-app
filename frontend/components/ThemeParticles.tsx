import type { CSSProperties } from "react";
import type { ParticleConfig } from "@/lib/themes";

// Deterministic pseudo-random number in [0, 1) so the layout never jumps
// between renders.
function rand(i: number, salt: number) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function ThemeParticles({
  config,
  intense = false,
}: {
  config?: ParticleConfig;
  /** Adds more particles, used once the countdown has finished. */
  intense?: boolean;
}) {
  if (!config) return null;

  const total = Math.round(config.count * (intense ? 1.6 : 1));
  const twinkle = config.motion === "twinkle";
  const [y0, y1] = config.yRange ?? [0, 100];

  return (
    <div className="particles" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => {
        const dur =
          (twinkle ? lerp(2.5, 6.5, rand(i, 3)) : lerp(9, 20, rand(i, 3))) *
          (config.speed ?? 1);
        const style = {
          left: `${rand(i, 1) * 100}%`,
          fontSize: `${lerp(config.size[0], config.size[1], rand(i, 2))}px`,
          animationDuration: `${dur}s`,
          animationDelay: `${-rand(i, 4) * dur}s`,
          color: config.colors?.[i % config.colors.length],
          "--drift": `${(rand(i, 5) - 0.5) * 160}px`,
          "--spin": `${(rand(i, 6) - 0.5) * (config.motion === "fall" ? 360 : 70)}deg`,
          "--o": (config.opacity ?? 0.9) * lerp(0.55, 1, rand(i, 8)),
          "--y": `${lerp(y0, y1, rand(i, 9))}%`,
        } as CSSProperties;
        const glyph = config.glyphs[Math.floor(rand(i, 7) * config.glyphs.length)];
        return (
          <span key={i} className={`particle particle--${config.motion}`} style={style}>
            {glyph}
          </span>
        );
      })}
    </div>
  );
}
