/**
 * Slow background motion that runs behind the card for the whole visit: gold dust, drifting clouds and
 * flags, rising lanterns, ripples, a turning mandala, falling leaves.
 * Server components with no JavaScript: positions come from the index (deterministic) and the movement is
 * CSS in invite.css. The layer is `fixed`, sits under the page content, and is hidden for reduced motion.
 */
import type { ReactNode } from "react";
import { FlagString } from "./himal";
import { MandalaArt } from "./mandala";
import { css, n, rand } from "./util";

function Layer({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden="true" className="inv-ambient pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {children}
    </div>
  );
}

const pct = (v: number) => `${n(v * 100)}%`;

/** Envelope: gold dust that twinkles. */
export function SparkleAmbient() {
  return (
    <Layer>
      {Array.from({ length: 26 }, (_, i) => {
        const size = 6 + Math.round(rand(i, 3) * 9);
        return (
          <span
            key={i}
            className="inv-spark"
            style={css({
              left: pct(rand(i, 1)), top: pct(rand(i, 2)), width: size, height: size,
              animationDelay: `${n(rand(i, 4) * -6)}s`, animationDuration: `${n(3.5 + rand(i, 5) * 4)}s`,
            })}
          />
        );
      })}
    </Layer>
  );
}

/**
 * Himal: clouds drifting past (fixed, like every ambient layer) and a string of prayer flags across the top of the
 * page. The flags scroll away with the page: a fixed row would slide behind headings and put cream text on white flags.
 */
export function HimalAmbient() {
  return (
    <>
      <Layer>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="inv-cloud"
            style={css({
              top: `${n(10 + rand(i, 1) * 70)}%`, width: `${n(46 + rand(i, 2) * 36)}vw`, height: `${n(10 + rand(i, 3) * 10)}vh`,
              animationDuration: `${n(80 + rand(i, 4) * 60)}s`, animationDelay: `${n(rand(i, 5) * -120)}s`,
            })}
          />
        ))}
      </Layer>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-0 mx-auto h-[72px] w-full max-w-xl">
        <svg viewBox="0 0 400 72" preserveAspectRatio="xMidYMin meet" className="h-full w-full">
          <FlagString p0={[-6, 8]} p1={[200, 46]} p2={[406, 6]} count={15} />
        </svg>
      </div>
    </>
  );
}

/** Diyo: lanterns that rise and sway. */
export function LanternAmbient() {
  return (
    <Layer>
      {Array.from({ length: 11 }, (_, i) => {
        const w = 14 + Math.round(rand(i, 3) * 14);
        return (
          <span
            key={i}
            className="inv-lantern"
            style={css({
              left: pct(rand(i, 1)), width: w, height: Math.round(w * 1.3),
              "--sway": `${Math.round((rand(i, 2) - 0.5) * 90)}px`,
              animationDuration: `${n(20 + rand(i, 4) * 18)}s`, animationDelay: `${n(rand(i, 5) * -38)}s`,
            })}
          />
        );
      })}
    </Layer>
  );
}

/** Kamal: ripples spreading across the water and a few fireflies. */
export function PondAmbient() {
  return (
    <Layer>
      {Array.from({ length: 8 }, (_, i) => {
        const w = 120 + Math.round(rand(i, 3) * 120);
        return (
          <span
            key={i}
            className="inv-pond-ripple"
            style={css({
              left: `calc(${pct(rand(i, 1))} - ${w / 2}px)`, top: pct(rand(i, 2)), width: w, height: Math.round(w * 0.34),
              animationDuration: `${n(6 + rand(i, 4) * 4)}s`, animationDelay: `${n(rand(i, 5) * -10)}s`,
            })}
          />
        );
      })}
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className="inv-firefly"
          style={css({
            left: pct(rand(i + 20, 1)), top: pct(rand(i + 20, 2)),
            "--dx": `${Math.round((rand(i, 6) - 0.5) * 120)}px`, "--dy": `${Math.round((rand(i, 7) - 0.5) * 120)}px`,
            animationDuration: `${n(7 + rand(i, 4) * 6)}s`, animationDelay: `${n(rand(i, 5) * -12)}s`,
          })}
        />
      ))}
    </Layer>
  );
}

/** Mandala: a huge, faint mandala turning slowly behind everything. */
export function MandalaAmbient() {
  return (
    <Layer>
      <div className="absolute left-1/2 top-1/2 aspect-square w-[max(150vw,150vh)] -translate-x-1/2 -translate-y-1/2 opacity-[0.1]">
        <div data-open="" className="inv-spin-slow h-full w-full" style={css({ "--dur": "300s" })}>
          <MandalaArt className="h-full w-full" />
        </div>
      </div>
    </Layer>
  );
}

/** Leaves or petals drifting slowly down the page. */
function FallAmbient({ colors, shape }: { colors: string[]; shape: "leaf" | "petal" }) {
  return (
    <Layer>
      {Array.from({ length: 14 }, (_, i) => {
        const w = 10 + Math.round(rand(i, 3) * 10);
        return (
          <span
            key={i}
            className={shape === "petal" ? "inv-leaf inv-leaf-petal" : "inv-leaf"}
            style={css({
              left: pct(rand(i, 1)), width: w, height: Math.round(w * 0.62), background: colors[i % colors.length],
              "--drift": `${Math.round((rand(i, 2) - 0.5) * 160)}px`, "--spin": `${Math.round(200 + rand(i, 6) * 520)}deg`,
              animationDuration: `${n(18 + rand(i, 4) * 18)}s`, animationDelay: `${n(rand(i, 5) * -36)}s`,
            })}
          />
        );
      })}
    </Layer>
  );
}

/** Mehendi: leaves. */
export const LeafAmbient = () => <FallAmbient shape="leaf" colors={["#7f9a45", "#a8b95a", "#c9983a", "#5f7b33"]} />;
/** Gulabi: blush and rose petals. */
export const RosePetalAmbient = () => <FallAmbient shape="petal" colors={["#f4a7bd", "#f08aa8", "#fff0f3", "#e8b98f"]} />;
/** Phuldwar: marigold petals. */
export const MarigoldAmbient = () => <FallAmbient shape="petal" colors={["#f08c1a", "#f7b733", "#e8a317", "#ffd966"]} />;
/** Durbar: ivory and blush petals. */
export const IvoryPetalAmbient = () => <FallAmbient shape="petal" colors={["#ffffff", "#f4d6dc", "#e6c27a", "#fff3d6"]} />;
/** Jaimala: marigold and rose petals together. */
export const GarlandPetalAmbient = () => <FallAmbient shape="petal" colors={["#f08c1a", "#f7b733", "#d6405e", "#f07a92"]} />;

const WINGS = ["#f2a0b8", "#f6c453", "#9ec9f0", "#c9a2e8"];
const WING = "M12 10 C6 0 0 2 2 8 C3 12 8 12 12 10Z M12 10 C8 12 4 16 7 18 C10 19 12 14 12 10Z";

/** Bagaincha: a few butterflies crossing the page, each flapping as it goes. */
export function ButterflyAmbient() {
  return (
    <Layer>
      {Array.from({ length: 5 }, (_, i) => {
        const size = n(18 + rand(i, 2) * 10);
        const flap = { animationDelay: `${n(rand(i, 6) * -0.4)}s` };
        return (
          <span
            key={i}
            className="inv-butterfly"
            style={css({
              top: `${n(12 + rand(i, 1) * 70)}%`, "--wing": WINGS[i % WINGS.length],
              animationDuration: `${n(30 + rand(i, 4) * 26)}s`, animationDelay: `${n(rand(i, 5) * -50)}s`,
            })}
          >
            <svg viewBox="0 0 24 20" width={size} height={n(size * 0.83)}>
              <g className="inv-wing" style={flap}>
                <path d={WING} fill="var(--wing)" stroke="#00000033" strokeWidth="0.5" />
              </g>
              <g transform="translate(24 0) scale(-1 1)">
                <g className="inv-wing" style={flap}>
                  <path d={WING} fill="var(--wing)" stroke="#00000033" strokeWidth="0.5" />
                </g>
              </g>
              <path d="M12 5 V15" stroke="#3a2a1a" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </span>
        );
      })}
    </Layer>
  );
}

/** Agni: embers drifting up from the fire, glowing and fading as they rise. */
export function EmberAmbient() {
  return (
    <Layer>
      {Array.from({ length: 22 }, (_, i) => {
        const size = 2 + Math.round(rand(i, 3) * 4);
        return (
          <span
            key={i}
            className="inv-ember"
            style={css({
              left: pct(rand(i, 1)), width: size, height: size,
              "--sway": `${Math.round((rand(i, 2) - 0.5) * 80)}px`,
              animationDuration: `${n(9 + rand(i, 4) * 10)}s`, animationDelay: `${n(rand(i, 5) * -19)}s`,
            })}
          />
        );
      })}
    </Layer>
  );
}
