/** Sparks rising from a fire: they drift up and sideways, cool from yellow to red, and shrink away. Additive blending. */
import { glowSprite } from "./sprites";
import type { Rand } from "./petals";

type Ember = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; hot: number; phase: number };

export class EmberField {
  embers: Ember[] = [];
  private acc = 0;
  constructor(private rand: Rand = Math.random) {}

  /** `rate` embers a second leave the point (x, y); the width is how far across the fire they start */
  step(dt: number, x: number, y: number, width: number, rate: number) {
    this.acc += dt * rate;
    while (this.acc >= 1 && this.embers.length < 160) {
      this.acc -= 1;
      this.embers.push({
        x: x + (this.rand() - 0.5) * width,
        y: y - this.rand() * 10,
        vx: (this.rand() - 0.5) * 24,
        vy: -(46 + this.rand() * 92),
        life: 0,
        max: 1.6 + this.rand() * 2.2,
        r: 1.2 + this.rand() * 2.2,
        hot: this.rand(),
        phase: this.rand() * 6.3,
      });
    }
    if (this.acc > 4) this.acc = 0;
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.life += dt;
      if (e.life >= e.max) {
        this.embers.splice(i, 1);
        continue;
      }
      e.x += (e.vx + Math.sin(e.life * 3.2 + e.phase) * 26) * dt;
      e.y += e.vy * dt;
      e.vy *= 0.997;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.globalCompositeOperation = "lighter";
    for (const e of this.embers) {
      const f = 1 - e.life / e.max;
      const rgb = f > 0.6 && e.hot > 0.4 ? "255,226,140" : f > 0.3 ? "255,150,60" : "230,70,40";
      const size = e.r * (0.45 + f) * 9;
      ctx.globalAlpha = Math.min(1, f * 1.5);
      ctx.drawImage(glowSprite(rgb), e.x - size / 2, e.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  get active() {
    return this.embers.length > 0;
  }
}
