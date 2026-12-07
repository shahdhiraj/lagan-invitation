/**
 * RoyalMandalaBackground: a large antique-gold mandala drawn as SVG in five separate rings (outer floral ring, engraved border, geometric star,
 * lotus petals, central motif). The rings turn slowly and independently (clockwise and counter-clockwise, 85-130 s a turn), answer the scroll
 * direction a little, drift upward at their own parallax speeds, and settle into a symmetrical composition for the finale. The mandala is
 * revealed through a circle that grows from the middle. It sits behind everything and stays secondary to the invitation.
 */
import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION } from "./motion";

gsap.registerPlugin(ScrollTrigger);

const f = (n: number) => +n.toFixed(2);
const pol = (r: number, deg: number): [number, number] => [f(r * Math.sin((deg * Math.PI) / 180)), f(-r * Math.cos((deg * Math.PI) / 180))];

/** a pointed petal from the centre out to radius r, w wide */
const petal = (r: number, w: number, r0 = 0) => `M0,${-r0} C${w},${-(r0 + (r - r0) * 0.35)} ${w * 0.8},${-(r0 + (r - r0) * 0.8)} 0,${-r} C${-w * 0.8},${-(r0 + (r - r0) * 0.8)} ${-w},${-(r0 + (r - r0) * 0.35)} 0,${-r0}Z`;
const star = (n: number, ro: number, ri: number, off = 0) =>
  Array.from({ length: n * 2 }, (_, i) => pol(i % 2 ? ri : ro, off + (i * 180) / n))
    .map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`)
    .join("") + "Z";

function OuterFloral() {
  const units = useMemo(() => Array.from({ length: 24 }, (_, i) => i * 15), []);
  return (
    <g className="rh-m-stroke">
      {units.map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={petal(468, 20, 410)} className="rh-m-fill" />
          <path d={petal(446, 12, 408)} transform="rotate(-9)" />
          <path d={petal(446, 12, 408)} transform="rotate(9)" />
          <path d="M0,-486 C6,-478 6,-470 0,-462 C-6,-470 -6,-478 0,-486Z" />
          <circle cx="0" cy="-398" r="3.4" className="rh-m-solid" />
        </g>
      ))}
      <circle r="496" strokeWidth="1.2" fill="none" />
    </g>
  );
}

function EngravedBorder() {
  return (
    <g className="rh-m-stroke" fill="none">
      <circle r="398" strokeWidth="2.4" />
      <circle r="388" strokeWidth="0.8" />
      <circle r="374" strokeWidth="4" strokeDasharray="1.5 8.5" strokeLinecap="round" />
      <circle r="358" strokeWidth="0.9" />
      <circle r="350" strokeWidth="2" />
      {Array.from({ length: 48 }, (_, i) => {
        const [x, y] = pol(366, i * 7.5);
        return <circle key={i} cx={x} cy={y} r="1.8" className="rh-m-solid" />;
      })}
    </g>
  );
}

function Geometric() {
  return (
    <g className="rh-m-stroke" fill="none">
      <path d={star(16, 336, 268)} strokeWidth="1.4" />
      <path d={star(16, 336, 268, 11.25)} strokeWidth="0.9" />
      <path d={star(8, 300, 232, 0)} strokeWidth="1.1" />
      <circle r="262" strokeWidth="1.2" />
      <circle r="254" strokeWidth="0.7" />
      {Array.from({ length: 32 }, (_, i) => {
        const [x1, y1] = pol(254, i * 11.25);
        const [x2, y2] = pol(262, i * 11.25);
        return <path key={i} d={`M${x1},${y1}L${x2},${y2}`} strokeWidth="1" />;
      })}
    </g>
  );
}

function LotusLayer() {
  return (
    <g className="rh-m-stroke">
      {Array.from({ length: 16 }, (_, i) => (
        <path key={`o${i}`} d={petal(244, 38, 120)} transform={`rotate(${i * 22.5})`} className="rh-m-fill rh-m-petal" style={{ ["--i" as string]: i }} />
      ))}
      {Array.from({ length: 16 }, (_, i) => (
        <path key={`i${i}`} d={petal(188, 28, 96)} transform={`rotate(${i * 22.5 + 11.25})`} className="rh-m-fill rh-m-petal" style={{ ["--i" as string]: i + 16 }} />
      ))}
    </g>
  );
}

function CentralMotif() {
  return (
    <g className="rh-m-stroke">
      <circle r="104" strokeWidth="2" fill="none" />
      <circle r="94" strokeWidth="0.8" fill="none" />
      <path d={star(8, 92, 52)} strokeWidth="1.4" className="rh-m-fill" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={petal(72, 17, 12)} transform={`rotate(${i * 45 + 22.5})`} className="rh-m-fill" />
      ))}
      <circle r="22" strokeWidth="1.6" className="rh-m-fill" />
      <circle r="9" className="rh-m-solid" />
    </g>
  );
}

const RINGS = [
  { id: "outer", cls: "rh-ring-outer", par: MOTION.parallax.outerMandala, dur: MOTION.mandala.outer, dir: 1, node: <OuterFloral /> },
  { id: "border", cls: "rh-ring-border", par: MOTION.parallax.outerMandala, dur: MOTION.mandala.lotus, dir: -1, node: <EngravedBorder /> },
  { id: "geo", cls: "rh-ring-geo", par: MOTION.parallax.innerMandala, dur: MOTION.mandala.inner, dir: -1, node: <Geometric /> },
  { id: "lotus", cls: "rh-ring-lotus", par: MOTION.parallax.innerMandala, dur: MOTION.mandala.geometric, dir: 1, node: <LotusLayer /> },
  { id: "motif", cls: "rh-ring-motif", par: MOTION.parallax.innerMandala, dur: 0, dir: 0, node: <CentralMotif /> },
] as const;

/** the gradients, once for the page: a champagne-to-antique gold whose highlight travels slowly round the engraving */
export function MandalaDefs() {
  return (
    <svg width="0" height="0" className="rh-defs" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="rh-gold" gradientUnits="userSpaceOnUse" x1="-500" y1="-500" x2="500" y2="500">
          <stop offset="0" stopColor="#a87930" />
          <stop offset="0.3" stopColor="#c89b4f" />
          <stop offset="0.5" stopColor="#e8ca88" />
          <stop offset="0.7" stopColor="#c89b4f" />
          <stop offset="1" stopColor="#a87930" />
          <animateTransform attributeName="gradientTransform" type="rotate" from="0 0 0" to="360 0 0" dur="70s" repeatCount="indefinite" />
        </linearGradient>
        <radialGradient id="rh-gold-fill" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="500">
          <stop offset="0" stopColor="#e8ca88" stopOpacity="0.22" />
          <stop offset="1" stopColor="#a87930" stopOpacity="0.06" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function RoyalMandalaBackground({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const rings = [...el.querySelectorAll<SVGSVGElement>("[data-ring]")];
    const spins = new Map<Element, gsap.core.Tween>();
    const spin = (ring: Element, dur: number, dir: number) => {
      if (!dur || !dir) return;
      spins.get(ring)?.kill();
      spins.set(ring, gsap.to(ring, { rotation: `${dir > 0 ? "+" : "-"}=360`, duration: dur, ease: "none", repeat: -1, transformOrigin: "50% 50%" }));
    };
    const ctx = gsap.context(() => {
      // the centre motif breathes
      const motif = el.querySelector(".rh-ring-motif");
      if (motif && !reduced) gsap.to(motif, { scale: MOTION.motifScale, duration: 6.5, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "50% 50%" });
      if (reduced) return;
      rings.forEach((r) => spin(r, Number(r.dataset.dur), Number(r.dataset.dir)));
      // the scroll direction nudges the turning: scrolling down turns a little faster, scrolling up slows it, and it eases back to its own pace
      const vel = { v: 0 };
      let settled = false;
      const tick = () => {
        if (settled) return;
        vel.v *= 0.93;
        const ts = Math.max(-1.2, Math.min(3, 1 + vel.v / 1400));
        spins.forEach((t) => t.timeScale(ts));
      };
      gsap.ticker.add(tick);
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: (self) => (vel.v = self.getVelocity()) });
      // the finale: every ring settles to a symmetrical angle; leaving it, they turn again
      const zone = document.querySelector("[data-finale-zone]");
      if (zone) {
        ScrollTrigger.create({
          trigger: zone,
          start: "top 62%",
          onEnter: () => {
            settled = true;
            spins.forEach((t) => t.kill());
            spins.clear();
            rings.forEach((r) => {
              const now = Number(gsap.getProperty(r, "rotation"));
              gsap.to(r, { rotation: Math.round(now / MOTION.symmetry) * MOTION.symmetry, duration: 3.2, ease: "power2.inOut" });
            });
            el.dataset.finale = "";
          },
          onLeaveBack: () => {
            settled = false;
            delete el.dataset.finale;
            rings.forEach((r) => {
              gsap.killTweensOf(r, "rotation");
              spin(r, Number(r.dataset.dur), Number(r.dataset.dir));
            });
          },
        });
      }
      // the layers drift upward at their own speeds
      el.querySelectorAll<HTMLElement>("[data-drift]").forEach((g) => {
        gsap.to(g, { y: -Number(g.dataset.drift) * 420, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } });
      });
      // a fine pointer moves the whole mandala a few pixels
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const qx = gsap.quickTo(el, "--px", { duration: 1.6, ease: "power3.out" });
        const qy = gsap.quickTo(el, "--py", { duration: 1.6, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          qx((e.clientX / window.innerWidth - 0.5) * 18);
          qy((e.clientY / window.innerHeight - 0.5) * 12);
        };
        window.addEventListener("pointermove", move, { passive: true });
        return () => {
          window.removeEventListener("pointermove", move);
          gsap.ticker.remove(tick);
        };
      }
      return () => gsap.ticker.remove(tick);
    }, el);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <div className="rh-mandala" ref={root} aria-hidden="true">
      <div className="rh-mandala-in">
        <div className="rh-mandala-halo" />
        {[RINGS.slice(0, 2), RINGS.slice(2)].map((group, gi) => (
          <div key={gi} className="rh-mandala-group" data-drift={group[0].par}>
            {group.map((r) => (
              <svg key={r.id} className={`rh-ring ${r.cls}`} data-ring={r.id} data-dur={r.dur} data-dir={r.dir} viewBox="-500 -500 1000 1000">
                {r.node}
              </svg>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

