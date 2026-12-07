/**
 * Pre-rendered pictures for the canvas effects: a rose petal, a leaf, and a soft glow. They are drawn once to small offscreen
 * canvases and stamped with drawImage, which is far cheaper than building paths for every particle every frame.
 */
const SIZE = 72;

function make(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  return [c, c.getContext("2d") as CanvasRenderingContext2D];
}

const cache = new Map<string, HTMLCanvasElement>();
const cached = (key: string, build: () => HTMLCanvasElement) => {
  let c = cache.get(key);
  if (!c) {
    c = build();
    cache.set(key, c);
  }
  return c;
};

/** A rose petal: broad and softly lobed at the tip, narrow at the base, deeper in colour where it joins the flower. */
export function petalSprite([light, dark]: [string, string]): HTMLCanvasElement {
  return cached(`p${light}${dark}`, () => {
    const [c, x] = make();
    const s = SIZE;
    x.beginPath();
    x.moveTo(0.5 * s, 0.98 * s);
    x.bezierCurveTo(0.12 * s, 0.86 * s, -0.06 * s, 0.46 * s, 0.1 * s, 0.16 * s);
    x.quadraticCurveTo(0.3 * s, -0.02 * s, 0.5 * s, 0.1 * s);
    x.quadraticCurveTo(0.7 * s, -0.02 * s, 0.9 * s, 0.16 * s);
    x.bezierCurveTo(1.06 * s, 0.46 * s, 0.88 * s, 0.86 * s, 0.5 * s, 0.98 * s);
    x.closePath();
    const g = x.createRadialGradient(0.5 * s, 1.0 * s, 0.04 * s, 0.5 * s, 0.4 * s, 0.7 * s);
    g.addColorStop(0, dark);
    g.addColorStop(0.55, light);
    g.addColorStop(1, light);
    x.fillStyle = g;
    x.fill();
    // a soft vein and a lit edge, so it reads as a petal and not a flat shape
    x.lineWidth = 1.2;
    x.strokeStyle = "rgba(255,255,255,0.22)";
    x.stroke();
    x.beginPath();
    x.moveTo(0.5 * s, 0.94 * s);
    x.quadraticCurveTo(0.5 * s, 0.5 * s, 0.5 * s, 0.2 * s);
    x.strokeStyle = "rgba(60,0,10,0.18)";
    x.stroke();
    return c;
  });
}

/** A leaf with a midrib and a few side veins. */
export function leafSprite([light, dark]: [string, string]): HTMLCanvasElement {
  return cached(`l${light}${dark}`, () => {
    const [c, x] = make();
    const s = SIZE;
    x.beginPath();
    x.moveTo(0.5 * s, 0.99 * s);
    x.bezierCurveTo(-0.12 * s, 0.7 * s, -0.04 * s, 0.2 * s, 0.5 * s, 0.01 * s);
    x.bezierCurveTo(1.04 * s, 0.2 * s, 1.12 * s, 0.7 * s, 0.5 * s, 0.99 * s);
    x.closePath();
    const g = x.createLinearGradient(0.1 * s, 0.1 * s, 0.9 * s, 0.9 * s);
    g.addColorStop(0, light);
    g.addColorStop(1, dark);
    x.fillStyle = g;
    x.fill();
    x.strokeStyle = "rgba(235,255,210,0.38)";
    x.lineWidth = 1.4;
    x.beginPath();
    x.moveTo(0.5 * s, 0.97 * s);
    x.lineTo(0.5 * s, 0.1 * s);
    x.stroke();
    x.lineWidth = 0.9;
    for (const [y, dx] of [[0.72, 0.2], [0.55, 0.24], [0.38, 0.18]] as const) {
      x.beginPath();
      x.moveTo(0.5 * s, y * s);
      x.lineTo((0.5 - dx) * s, (y - 0.12) * s);
      x.moveTo(0.5 * s, y * s);
      x.lineTo((0.5 + dx) * s, (y - 0.12) * s);
      x.stroke();
    }
    return c;
  });
}

/** A peacock feather: a long green leaf of barbs, a gold quill and an eye at the tip. */
export function featherSprite([barb, eye]: [string, string]): HTMLCanvasElement {
  return cached(`f${barb}${eye}`, () => {
    const [c, x] = make();
    const s = SIZE;
    x.beginPath();
    x.moveTo(0.5 * s, 0.99 * s);
    x.bezierCurveTo(0.12 * s, 0.8 * s, 0.1 * s, 0.3 * s, 0.5 * s, 0.1 * s);
    x.bezierCurveTo(0.9 * s, 0.3 * s, 0.88 * s, 0.8 * s, 0.5 * s, 0.99 * s);
    x.closePath();
    const g = x.createLinearGradient(0, 0.1 * s, 0, s);
    g.addColorStop(0, barb);
    g.addColorStop(1, "#0a3d3a");
    x.fillStyle = g;
    x.fill();
    x.strokeStyle = "#e6c98d";
    x.lineWidth = 1.4;
    x.beginPath();
    x.moveTo(0.5 * s, 0.98 * s);
    x.lineTo(0.5 * s, 0.2 * s);
    x.stroke();
    for (const [rx, ry, col] of [[0.2, 0.27, "#c7a15a"], [0.15, 0.22, eye], [0.1, 0.16, "#1c4fa3"], [0.05, 0.08, "#0b1c4a"]] as const) {
      x.fillStyle = col;
      x.beginPath();
      x.ellipse(0.5 * s, 0.24 * s, rx * s * 0.7, ry * s * 0.62, 0, 0, Math.PI * 2);
      x.fill();
    }
    return c;
  });
}

/** A round glow for sparks and embers: bright core, coloured halo, transparent edge. Drawn with additive blending. */
export function glowSprite(rgb: string): HTMLCanvasElement {
  return cached(`g${rgb}`, () => {
    const [c, x] = make();
    const m = SIZE / 2;
    const g = x.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, `rgba(${rgb},0.95)`);
    g.addColorStop(0.5, `rgba(${rgb},0.34)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, SIZE, SIZE);
    return c;
  });
}

export const SPRITE_SIZE = SIZE;
