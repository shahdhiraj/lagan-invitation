/**
 * Rose petals and leaves falling through the page. The simulation is plain data (no canvas needed to step it), so it is
 * testable; drawing stamps pre-rendered sprites. Each piece has a depth: far ones are small, slow and faint, near ones larger
 * and quicker, which is what makes a flat canvas read as falling through a room. A petal tumbles by flipping about its own axis.
 */
import { SPRITE_SIZE } from "./sprites";

export type Rand = () => number;

export type PetalPiece = {
  x: number;
  y: number;
  vy: number;
  sway: number;
  swayHz: number;
  phase: number;
  rot: number;
  vr: number;
  flip: number;
  flipHz: number;
  size: number;
  alpha: number;
  sprite: number;
  leaf: boolean;
  /** a burst piece: it falls once and is not replaced */
  temp: boolean;
};

export class PetalField {
  pieces: PetalPiece[] = [];
  w = 0;
  h = 0;
  /** 1 = full density; lowered automatically when frames run long */
  quality = 1;
  private time = 0;
  private avg = 1 / 60;

  constructor(
    private petalCount: number,
    private leafCount: number,
    private rand: Rand = Math.random,
  ) {}

  /** the steady number of pieces for this width: a phone gets fewer, a wide screen more */
  get target(): number {
    const base = Math.min(80, Math.max(22, Math.round(this.w / 18)));
    return Math.round(base * this.quality);
  }

  resize(w: number, h: number) {
    const first = this.w === 0;
    this.w = w;
    this.h = h;
    if (first && w > 1) this.seed();
  }

  /** fill the screen at once, so the rain is already falling when the page appears */
  private seed() {
    for (let i = 0; i < this.target; i++) this.pieces.push(this.make(false, this.rand() * this.h));
  }

  private make(temp: boolean, y: number): PetalPiece {
    const r = this.rand;
    const depth = 0.35 + r() * 0.65;
    const leaf = r() < 0.28;
    return {
      x: -20 + r() * (this.w + 40),
      y,
      vy: (38 + r() * 56) * (0.55 + depth * 0.75),
      sway: 14 + r() * 40,
      swayHz: 0.35 + r() * 0.7,
      phase: r() * Math.PI * 2,
      rot: r() * Math.PI * 2,
      vr: (r() - 0.5) * 2.2,
      flip: r() * Math.PI * 2,
      flipHz: 1.2 + r() * 2.4,
      size: (11 + r() * 15) * (0.6 + depth * 0.55),
      alpha: 0.4 + depth * 0.48,
      sprite: Math.floor(r() * (leaf ? this.leafCount : this.petalCount)),
      leaf,
      temp,
    };
  }

  /** a shower from above: used when an invitation opens or a date is revealed */
  burst(n = 52) {
    for (let i = 0; i < n; i++) this.pieces.push(this.make(true, -10 - this.rand() * this.h * 0.45));
  }

  step(dt: number) {
    this.time += dt;
    this.avg = this.avg * 0.96 + dt * 0.04;
    if (this.avg > 0.034) this.quality = Math.max(0.45, this.quality - 0.0015); // a slow device sheds density instead of stuttering
    const wind = Math.sin(this.time * 0.21) * 16;
    let steady = 0;
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const p = this.pieces[i];
      p.y += p.vy * dt;
      p.x += (Math.sin(this.time * p.swayHz * 2 + p.phase) * p.sway + wind) * dt;
      p.rot += p.vr * dt;
      p.flip += p.flipHz * dt;
      if (p.y > this.h + p.size * 1.5) {
        if (p.temp) {
          this.pieces.splice(i, 1);
          continue;
        }
        p.y = -p.size * 1.5;
        p.x = -20 + this.rand() * (this.w + 40);
      }
      if (!p.temp) steady++;
    }
    // top up (or let the extras fall away) to the target
    const need = this.target - steady;
    if (need > 0 && this.rand() < Math.min(1, need * 0.08)) this.pieces.push(this.make(false, -20));
    if (need < -2) {
      const k = this.pieces.findIndex((p) => !p.temp);
      if (k >= 0) this.pieces.splice(k, 1);
    }
  }

  draw(ctx: CanvasRenderingContext2D, petals: HTMLCanvasElement[], leaves: HTMLCanvasElement[]) {
    for (const p of this.pieces) {
      const c = Math.cos(p.flip);
      const squash = 0.22 + 0.78 * Math.abs(c);
      ctx.globalAlpha = p.alpha * (0.62 + 0.38 * Math.abs(c));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(p.size / SPRITE_SIZE, (p.size / SPRITE_SIZE) * squash);
      const img = (p.leaf ? leaves : petals)[p.sprite];
      if (img) ctx.drawImage(img, -SPRITE_SIZE / 2, -SPRITE_SIZE / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
