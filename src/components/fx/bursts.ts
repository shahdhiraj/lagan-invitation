/**
 * Fireworks and confetti for the date reveal. Pure simulation plus a draw method, so it can be stepped in a test without a
 * canvas. A rocket climbs on an eased path, bursts into one of four shapes (peony, ring, willow, heart), and its sparks fall
 * under gravity with drag and fade. Confetti is fired from the lower corners like a cannon, then flutters down.
 * Sparks use additive blending, so this is meant for the dark stage it is drawn on.
 */
import { glowSprite } from "./sprites";
import type { Rand } from "./petals";

const SPARK_COLORS = ["255,214,120", "255,120,140", "255,255,235", "255,160,70", "255,190,205", "240,90,110"];
const CONFETTI_COLORS = ["#f2c96b", "#e8435f", "#fff3dc", "#ff9d3c", "#f7a8b8", "#c7a15a", "#b5173a", "#7fbf6a"];

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; rgb: string; drag: number; grav: number; tw: number };
type Confetti = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; w: number; h: number; color: string; flip: number; flipHz: number; life: number; max: number; shape: 0 | 1 };
type Rocket = { delay: number; x: number; y0: number; x1: number; y1: number; t: number; dur: number; kind: Shape; rgb: string; rgb2: string; px?: number; py?: number };
type Shape = "peony" | "ring" | "willow" | "heart";

const MAX_SPARKS = 1500;
const MAX_CONFETTI = 420;

export class BurstField {
  sparks: Spark[] = [];
  confetti: Confetti[] = [];
  rockets: Rocket[] = [];
  w = 1;
  h = 1;

  constructor(private rand: Rand = Math.random) {}

  get active(): boolean {
    return this.sparks.length + this.confetti.length + this.rockets.length > 0;
  }

  private pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.rand() * a.length)];
  }

  /** `n` rockets, launched a fraction of a second apart from the lower middle of the stage */
  fireworks(w: number, h: number, n = 5) {
    this.w = w;
    this.h = h;
    const kinds: Shape[] = ["peony", "heart", "ring", "willow", "peony", "ring", "willow"];
    let at = 0;
    for (let i = 0; i < n; i++) {
      const x1 = w * (0.16 + this.rand() * 0.68);
      this.rockets.push({
        delay: at,
        x: x1 + (this.rand() - 0.5) * w * 0.12,
        y0: h + 8,
        x1,
        y1: h * (0.14 + this.rand() * 0.26),
        t: 0,
        dur: 0.8 + this.rand() * 0.35,
        kind: i === 1 ? "heart" : kinds[(i + Math.floor(this.rand() * 3)) % kinds.length],
        rgb: this.pick(SPARK_COLORS),
        rgb2: this.pick(SPARK_COLORS),
      });
      at += 0.3 + this.rand() * 0.34;
    }
  }

  /** a cannon blast from the bottom corners (or one corner) */
  confettiBlast(w: number, h: number, side: "both" | "left" | "right" = "both", n = 90) {
    this.w = w;
    this.h = h;
    const scale = Math.max(0.65, Math.min(1.5, Math.min(w, h * 1.1) / 640));
    const fire = (fromLeft: boolean, count: number) => {
      for (let i = 0; i < count && this.confetti.length < MAX_CONFETTI; i++) {
        const spread = (this.rand() - 0.5) * 0.7;
        const ang = (fromLeft ? -0.95 : -Math.PI + 0.95) + spread; // up and toward the middle
        const sp = (520 + this.rand() * 620) * scale;
        this.confetti.push({
          x: fromLeft ? -6 : w + 6,
          y: h + 6,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          rot: this.rand() * 6.3,
          vr: (this.rand() - 0.5) * 14,
          w: 6 + this.rand() * 7,
          h: 3 + this.rand() * 4,
          color: this.pick(CONFETTI_COLORS),
          flip: this.rand() * 6.3,
          flipHz: 5 + this.rand() * 9,
          life: 0,
          max: 4.2 + this.rand() * 2.6,
          shape: this.rand() < 0.22 ? 1 : 0,
        });
      }
    };
    if (side !== "right") fire(true, side === "both" ? Math.round(n / 2) : n);
    if (side !== "left") fire(false, side === "both" ? Math.round(n / 2) : n);
  }

  private explode(r: Rocket) {
    const k = Math.max(0.45, Math.min(1.4, Math.min(this.w, this.h * 1.2) / 640));
    const make = (vx: number, vy: number, rgb: string, life: number, grav: number, drag: number, rad = 2.6) => {
      if (this.sparks.length >= MAX_SPARKS) return;
      this.sparks.push({ x: r.x1, y: r.y1, vx, vy, life: 0, max: life * (0.85 + this.rand() * 0.3), r: rad * (0.8 + this.rand() * 0.5), rgb, drag, grav, tw: this.rand() * 6.3 });
    };
    if (r.kind === "heart") {
      const n = 64;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const x = 16 * Math.sin(t) ** 3;
        const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        make(x * 11.5 * k, y * 11.5 * k, i % 7 === 0 ? "255,255,235" : "255,110,140", 1.7, 70, 0.986, 2.8);
      }
      return;
    }
    const n = r.kind === "willow" ? 70 : r.kind === "ring" ? 56 : 86;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + this.rand() * 0.2;
      let sp: number;
      if (r.kind === "ring") sp = 230 * k;
      else if (r.kind === "willow") sp = (110 + this.rand() * 170) * k;
      else sp = (70 + Math.sqrt(this.rand()) * 250) * k; // peony: evenly filled disc
      const rgb = i % 3 === 0 ? r.rgb2 : r.rgb;
      if (r.kind === "willow") make(Math.cos(a) * sp, Math.sin(a) * sp, "255,205,110", 2.5, 120, 0.982, 2.2);
      else make(Math.cos(a) * sp, Math.sin(a) * sp, rgb, 1.35, 150, 0.985);
    }
    // a flash of white at the burst point
    for (let i = 0; i < 2; i++) make((this.rand() - 0.5) * 40, (this.rand() - 0.5) * 40, "255,226,160", 0.2, 0, 0.9, 2);
  }

  step(dt: number) {
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      if (r.delay > 0) {
        r.delay -= dt;
        continue;
      }
      r.t += dt / r.dur;
      if (r.t >= 1) {
        this.rockets.splice(i, 1);
        this.explode(r);
        continue;
      }
      const e = 1 - (1 - r.t) ** 2.2; // quick off the ground, slowing toward the top
      const x = r.x + (r.x1 - r.x) * e;
      const y = r.y0 + (r.y1 - r.y0) * e;
      // a continuous glowing tail: sparks laid along the path travelled since the last frame, not one per frame
      const px = r.px ?? x;
      const py = r.py ?? y;
      const n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 5));
      for (let k = 1; k <= n && this.sparks.length < MAX_SPARKS; k++) {
        const u = k / n;
        this.sparks.push({ x: px + (x - px) * u, y: py + (y - py) * u, vx: (this.rand() - 0.5) * 24, vy: 30 + this.rand() * 40, life: 0, max: 0.34 + this.rand() * 0.2, r: 1.2, rgb: "255,196,120", drag: 0.95, grav: 70, tw: 0 });
      }
      r.px = x;
      r.py = y;
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.max) {
        this.sparks.splice(i, 1);
        continue;
      }
      const d = s.drag ** (dt * 60);
      s.vx *= d;
      s.vy = s.vy * d + s.grav * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life += dt;
      if (c.life >= c.max || c.y > this.h + 30) {
        this.confetti.splice(i, 1);
        continue;
      }
      const d = 0.955 ** (dt * 60); // the cannon's speed bleeds off quickly, then it flutters
      c.vx *= d;
      c.vy = c.vy * d + 520 * dt;
      c.vy = Math.min(c.vy, 190);
      c.x += (c.vx + Math.sin(c.life * 3 + c.rot) * 38) * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      c.flip += c.flipHz * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const c of this.confetti) {
      const left = c.max - c.life;
      ctx.globalAlpha = left < 0.8 ? Math.max(0, left / 0.8) : 1;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.scale(1, Math.cos(c.flip));
      ctx.fillStyle = c.color;
      if (c.shape === 1) {
        ctx.beginPath();
        ctx.arc(0, 0, c.h * 0.8, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "lighter";
    for (const s of this.sparks) {
      const f = 1 - s.life / s.max;
      const tw = s.tw ? 0.72 + 0.28 * Math.sin(s.life * 26 + s.tw) : 1;
      const a = Math.min(1, f * 1.6) * tw;
      const size = s.r * (0.55 + f * 0.9) * 8;
      ctx.globalAlpha = a;
      ctx.drawImage(glowSprite(s.rgb), s.x - size / 2, s.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
}
