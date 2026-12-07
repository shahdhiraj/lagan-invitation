import { AbsoluteFill, Img, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Palette } from "./designs/meta";

export type WeddingFilmProps = {
  partnerOne: string;
  partnerTwo: string;
  otherNames: string;
  shubhaVivah: string;
  shloka?: string;
  hosts: string;
  blessings: string;
  photoSrc: string;
  hashtag?: string;
  andLabel: string;
  palette: Palette;
};

const FLOATING_GLYPHS = Array.from({ length: 18 }, (_, i) => {
  const rand = (k: number) => ((i * 9301 + k * 49297) % 233280) / 233280;
  return {
    xPct: 6 + rand(1) * 88,
    speed: 0.75 + rand(2) * 0.65,
    phase: rand(3) * 180,
    drift: (rand(4) - 0.5) * 44,
    size: 16 + rand(5) * 12,
    kind: i % 3 === 0 ? "heart" : i % 3 === 1 ? "leaf" : "flower",
  };
});

function RemotionParticleLayer({ palette }: { palette: Palette }) {
  const frame = useCurrentFrame();
  const { durationInFrames, height, width } = useVideoConfig();

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {FLOATING_GLYPHS.map((p, idx) => {
        const progress = ((frame * p.speed + p.phase) % durationInFrames) / durationInFrames;
        const y = interpolate(progress, [0, 1], [-50, height + 50]);
        const x = (p.xPct / 100) * width + Math.sin(progress * Math.PI * 3 + idx) * p.drift;
        const rot = progress * 240 + idx * 35;
        const op = interpolate(progress, [0, 0.12, 0.85, 1], [0, 0.85, 0.85, 0]);
        const color =
          p.kind === "heart" ? "#e24a6b" : p.kind === "leaf" ? "#7ea852" : idx % 2 === 0 ? palette.trim : palette.onStage;

        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: p.size,
              height: p.size,
              opacity: op,
              transform: `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg)`,
            }}
          >
            {p.kind === "heart" ? (
              <svg viewBox="0 0 24 24" width={p.size} height={p.size}>
                <path
                  d="M12 21.2s-7.4-4.7-9.6-9.1C.8 8.9 2.4 4.8 6 4.2c2.2-.4 4.3.7 6 2.8 1.7-2.1 3.8-3.2 6-2.8 3.6.6 5.2 4.7 3.6 7.9-2.2 4.4-9.6 9.1-9.6 9.1z"
                  fill={color}
                />
              </svg>
            ) : p.kind === "leaf" ? (
              <svg viewBox="0 0 24 24" width={p.size} height={p.size}>
                <path d="M20 4C11 4 5 9.5 4 19.5c9.5-1 15-6.8 16-15.5z" fill={color} />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width={p.size} height={p.size}>
                <g transform="translate(12 12)">
                  {[0, 72, 144, 216, 288].map((deg) => (
                    <ellipse key={deg} cx="0" cy="-5" rx="3" ry="4.8" transform={`rotate(${deg})`} fill={color} />
                  ))}
                  <circle cx="0" cy="0" r="2.4" fill="#fff6d6" />
                </g>
              </svg>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

/**
 * Scene 1: Symmetric mandala crest, golden borders & sacred wedding title.
 * Strictly frame-driven (`useCurrentFrame`, `spring`, `interpolate`) per Remotion rules.
 */
function IntroScene({
  shubhaVivah,
  shloka,
  blessings,
  hosts,
  palette,
}: Pick<WeddingFilmProps, "shubhaVivah" | "shloka" | "blessings" | "hosts" | "palette">) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scale = spring({ frame, fps, config: { damping: 18, stiffness: 90 } });
  const titleY = interpolate(frame, [0, 32], [36, 0], { extrapolateRight: "clamp" });
  const titleOpacity = interpolate(frame, [0, 26], [0, 1], { extrapolateRight: "clamp" });
  const ringRot = interpolate(frame, [0, 120], [0, 45]);
  const sceneOut = interpolate(frame, [95, 115], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        opacity: sceneOut,
        background: `radial-gradient(circle at 50% 45%, ${palette.stageGlow}, ${palette.stage} 62%, ${palette.stageDeep})`,
      }}
    >
      {/* Symmetric outer mandala halo */}
      <div
        style={{
          position: "absolute",
          width: 480,
          height: 480,
          borderRadius: "50%",
          border: `1.5px solid ${palette.trim}`,
          opacity: 0.25,
          transform: `scale(${scale}) rotate(${ringRot}deg)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 420,
          height: 420,
          borderRadius: "50%",
          border: `1px dashed ${palette.trim}`,
          opacity: 0.35,
          transform: `scale(${scale}) rotate(${-ringRot * 1.4}deg)`,
        }}
      />

      <div
        style={{
          textAlign: "center",
          paddingInline: 60,
          opacity: titleOpacity,
          transform: `translateY(${titleY}px) scale(${scale})`,
        }}
      >
        {shloka && (
          <p style={{ margin: 0, fontSize: 22, letterSpacing: "0.08em", color: palette.onStage, opacity: 0.9, fontWeight: 600 }}>
            {shloka}
          </p>
        )}
        <h2
          style={{
            marginTop: 14,
            marginBottom: 14,
            fontFamily: "var(--font-display)",
            fontSize: 82,
            lineHeight: 1.05,
            color: palette.onStage,
          }}
        >
          {shubhaVivah}
        </h2>
        <div
          style={{
            margin: "18px auto",
            height: 2,
            width: 220,
            background: `linear-gradient(90deg, transparent, ${palette.trim}, transparent)`,
          }}
        />
        <p style={{ margin: 0, fontSize: 18, letterSpacing: "0.22em", textTransform: "uppercase", color: palette.onStage, opacity: 0.85 }}>
          {blessings}
        </p>
        <p style={{ marginTop: 10, fontSize: 28, fontWeight: 600, color: palette.onStage }}>{hosts}</p>
      </div>
    </AbsoluteFill>
  );
}

/**
 * Scene 2: Split luxury photo frame with smooth Ken Burns glide & Couple Names hero card.
 */
function CouplePhotoScene({
  partnerOne,
  partnerTwo,
  otherNames,
  andLabel,
  photoSrc,
  palette,
}: Pick<WeddingFilmProps, "partnerOne" | "partnerTwo" | "otherNames" | "andLabel" | "photoSrc" | "palette">) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardEnter = spring({ frame, fps, config: { damping: 20, stiffness: 85 } });
  const imgScale = interpolate(frame, [0, 150], [1.0, 1.14], { extrapolateRight: "clamp" });
  const imgX = interpolate(frame, [0, 150], [0, -24], { extrapolateRight: "clamp" });
  const textFade = interpolate(frame, [12, 42], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const outFade = interpolate(frame, [130, 150], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        opacity: outFade,
        padding: 46,
        background: `radial-gradient(ellipse at 30% 50%, ${palette.stageGlow}, ${palette.stageDeep})`,
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.05fr 1fr",
          gap: 36,
          width: "100%",
          height: "100%",
          padding: 28,
          borderRadius: 24,
          border: `2px solid ${palette.trim}`,
          background: palette.surface,
          boxShadow: "0 30px 70px rgba(0,0,0,0.55)",
          transform: `scale(${0.92 + cardEnter * 0.08})`,
        }}
      >
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: 16,
            border: `4px solid ${palette.brand}`,
          }}
        >
          <Img
            src={photoSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${imgScale}) translate3d(${imgX}px, 0, 0)`,
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            opacity: textFade,
            paddingInline: 20,
          }}
        >
          <p
            style={{
              margin: 0,
              fontFamily: "var(--font-display)",
              fontSize: 78,
              lineHeight: 1.02,
              color: palette.brand,
            }}
          >
            {partnerOne}
          </p>
          <p
            style={{
              margin: "12px 0",
              fontFamily: "var(--font-display)",
              fontSize: 40,
              color: palette.trimInk,
            }}
          >
            {andLabel}
          </p>
          <p
            style={{
              margin: 0,
              fontFamily: "var(--font-display)",
              fontSize: 78,
              lineHeight: 1.02,
              color: palette.brand,
            }}
          >
            {partnerTwo}
          </p>
          <p style={{ marginTop: 18, fontSize: 26, fontWeight: 600, color: palette.trimInk }}>{otherNames}</p>
        </div>
      </div>
    </AbsoluteFill>
  );
}

/**
 * Scene 3: Closing blessings, lotus medallion & wedding hashtag keepsake frame.
 */
function FinaleScene({
  partnerOne,
  partnerTwo,
  andLabel,
  hashtag,
  blessings,
  palette,
}: Pick<WeddingFilmProps, "partnerOne" | "partnerTwo" | "andLabel" | "hashtag" | "blessings" | "palette">) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rise = spring({ frame, fps, config: { damping: 18, stiffness: 90 } });
  const glow = interpolate(frame, [0, 60, 120], [0.4, 0.9, 0.55]);

  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        background: `radial-gradient(circle at 50% 50%, ${palette.stageGlow}, ${palette.stage} 58%, ${palette.stageDeep})`,
      }}
    >
      <div
        style={{
          padding: "48px 72px",
          borderRadius: 28,
          border: `2px solid ${palette.trim}`,
          background: palette.stage,
          textAlign: "center",
          transform: `scale(${0.9 + rise * 0.1})`,
          boxShadow: `0 0 90px rgba(212, 165, 55, ${glow * 0.35})`,
        }}
      >
        <p style={{ margin: 0, fontSize: 18, letterSpacing: "0.24em", textTransform: "uppercase", color: palette.onStage, opacity: 0.85 }}>
          {blessings}
        </p>
        <p
          style={{
            marginTop: 16,
            marginBottom: 16,
            fontFamily: "var(--font-display)",
            fontSize: 84,
            lineHeight: 1.08,
            color: palette.onStage,
          }}
        >
          {partnerOne} {andLabel} {partnerTwo}
        </p>
        {hashtag && (
          <span
            style={{
              display: "inline-block",
              padding: "8px 24px",
              borderRadius: 999,
              border: `1.5px solid ${palette.trim}`,
              backgroundColor: palette.surface,
              color: palette.brand,
              fontSize: 22,
              fontFamily: "monospace",
              fontWeight: 700,
            }}
          >
            {hashtag}
          </span>
        )}
      </div>
    </AbsoluteFill>
  );
}

/**
 * Main Remotion wedding cinema composition rendered live in `@remotion/player`
 * with deterministic frame choreography and zero CSS transition/animation calls.
 */
export function WeddingFilmComposition(props: WeddingFilmProps) {
  return (
    <AbsoluteFill style={{ backgroundColor: props.palette.stageDeep }}>
      <Sequence from={0} durationInFrames={115}>
        <IntroScene
          shubhaVivah={props.shubhaVivah}
          shloka={props.shloka}
          blessings={props.blessings}
          hosts={props.hosts}
          palette={props.palette}
        />
      </Sequence>

      <Sequence from={105} durationInFrames={150}>
        <CouplePhotoScene
          partnerOne={props.partnerOne}
          partnerTwo={props.partnerTwo}
          otherNames={props.otherNames}
          andLabel={props.andLabel}
          photoSrc={props.photoSrc}
          palette={props.palette}
        />
      </Sequence>

      <Sequence from={240} durationInFrames={120}>
        <FinaleScene
          partnerOne={props.partnerOne}
          partnerTwo={props.partnerTwo}
          andLabel={props.andLabel}
          hashtag={props.hashtag}
          blessings={props.blessings}
          palette={props.palette}
        />
      </Sequence>

      {/* Continuous flower, leaf, and heart motion overlay across all frames */}
      <RemotionParticleLayer palette={props.palette} />
    </AbsoluteFill>
  );
}
