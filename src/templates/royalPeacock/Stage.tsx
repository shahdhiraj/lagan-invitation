/**
 * The cinematic stage: the two supplied pictures at their true 16:9 ratio, a very slow camera, a faint warm light and a
 * burgundy vignette, with the scene's words laid in the safe area of the parchment. The pictures are flattened compositions,
 * so nothing is faked as a separate layer: the camera moves the whole picture by at most 1.5% and 4px, and the words move on
 * their own.
 */
import type { ReactNode, Ref } from "react";
import { RP_IMAGES, SCENES } from "./config";

/**
 * Both pictures are always in the page, and the change of scene is one controlled dissolve with no third image and nothing
 * generated. The parchment picture is the base; the Ganesh picture sits over it and fades out to reveal it (or back in).
 *
 * The two artworks share the peacocks, flowers, velvet and border exactly, but the painted heading (and its lotus rule) sits
 * higher in the Ganesh picture than in the parchment one, so a plain cross-fade would show two headings at half strength for
 * about a second. So the Ganesh picture is laid twice, the same file: the whole picture dissolves slowly (the idol, the lamps and
 * the mantra simply fade away over bare parchment), while a copy masked to just the heading band holds the Ganesh heading
 * perfectly sharp and then hands over to the parchment heading in a quick 0.3s at the end. Only that brief hand-over shows
 * both headings.
 */
export function CinematicImageTransition({ image }: { image: "ganesh" | "background" }) {
  const on = image === "ganesh" ? "" : undefined;
  return (
    <>
      <img className="rp-img rp-img-bg" src={RP_IMAGES.background.webp} alt="" width={1672} height={941} decoding="async" draggable={false} />
      <img className="rp-img rp-img-ganesh" data-on={on} src={RP_IMAGES.ganesh.webp} alt="" width={1672} height={941} decoding="async" fetchPriority="high" draggable={false} />
      <img className="rp-img rp-img-ganesh rp-img-head" data-on={on} src={RP_IMAGES.ganesh.webp} alt="" width={1672} height={941} decoding="async" draggable={false} />
    </>
  );
}

/** The picture and its slow camera move. */
export function WeddingBackground({ image, scene, scrollCam = false }: { image: "ganesh" | "background"; scene: number; /** the camera is driven by the scroll (CSS variables) instead of its own slow drift */ scrollCam?: boolean }) {
  return (
    <div className="rp-cam" data-cam={scrollCam ? "scroll" : scene === 0 ? "ganesh" : scene % 2 ? "a" : "b"} aria-hidden="true">
      <CinematicImageTransition image={image} />
    </div>
  );
}

/** A faint moving warm light, and (on the opening scene only) the glow around the idol that rises and softens. */
export function AmbientLighting({ scene }: { scene: number }) {
  return (
    <div className="rp-light" data-scene={scene} aria-hidden="true">
      <span className="rp-light-a" />
      {scene === 0 && <span key="idol" className="rp-idol" />}
    </div>
  );
}

export function InvitationStage({ scene, paused, children, stageRef, scrollCam = false, onPointerMove }: { scene: number; paused: boolean; children?: ReactNode; stageRef?: Ref<HTMLDivElement>; scrollCam?: boolean; onPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void }) {
  const image = SCENES[scene]?.image ?? "background";
  return (
    <div ref={stageRef} className="rp-stage" data-scene={scene} data-image={image} data-paused={paused ? "" : undefined} onPointerMove={onPointerMove}>
      <WeddingBackground image={image} scene={scene} scrollCam={scrollCam} />
      <AmbientLighting scene={scene} />
      <div className="rp-vignette" aria-hidden="true" />
      {children}
    </div>
  );
}
