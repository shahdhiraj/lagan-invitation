import { DhokaDressing, DhokaFrame, DhokaLeaf } from "./DhokaArt";
import { OPENING } from "./geometry";

/**
 * Static Dhoka door for previews. Inside a `group` link the doors open slightly on hover or focus.
 */
export function DoorPreview({ uid, className = "" }: { uid: string; className?: string }) {
  const leaf = "absolute inset-y-0 w-1/2 transition-transform duration-700 ease-out";
  return (
    <div className={`relative aspect-[300/440] ${className}`} style={{ perspective: "900px" }}>
      <DhokaFrame uid={uid} />
      <div
        className="absolute"
        style={{
          left: `${OPENING.left * 100}%`,
          top: `${OPENING.top * 100}%`,
          width: `${OPENING.width * 100}%`,
          height: `${OPENING.height * 100}%`,
          transformStyle: "preserve-3d",
        }}
      >
        <div className={`${leaf} left-0 origin-left group-hover:[transform:rotateY(-35deg)] group-focus-visible:[transform:rotateY(-35deg)]`}>
          <DhokaLeaf uid={`${uid}-l`} />
        </div>
        <div className={`${leaf} right-0 origin-right group-hover:[transform:rotateY(35deg)] group-focus-visible:[transform:rotateY(35deg)]`}>
          <div className="h-full w-full -scale-x-100">
            <DhokaLeaf uid={`${uid}-r`} />
          </div>
        </div>
      </div>
      <DhokaDressing uid={uid} />
    </div>
  );
}
