/**
 * Dhoka: carved wooden doors with brass rings, a toran of mango leaves and marigolds, two lit kalash.
 * The door leaves hinge open when an ancestor carries `data-open` (see invite.css, `.inv-dhoka-leaf`).
 */
import { DhokaDressing, DhokaFrame, DhokaLeaf } from "../DhokaArt";
import { OPENING } from "../geometry";
import { KalashEmblem, Ornament } from "../Ornaments";

export function DhokaGate() {
  return (
    <>
      <DhokaFrame uid="gate" />
      <span
        className="absolute"
        style={{
          left: `${OPENING.left * 100}%`,
          top: `${OPENING.top * 100}%`,
          width: `${OPENING.width * 100}%`,
          height: `${OPENING.height * 100}%`,
          transformStyle: "preserve-3d",
        }}
      >
        <span className="inv-dhoka-leaf inv-dhoka-leaf-l absolute inset-y-0 left-0 w-1/2 origin-left">
          <DhokaLeaf uid="gate-l" />
        </span>
        <span className="inv-dhoka-leaf inv-dhoka-leaf-r absolute inset-y-0 right-0 w-1/2 origin-right">
          <span className="block h-full w-full -scale-x-100">
            <DhokaLeaf uid="gate-r" />
          </span>
        </span>
      </span>
      <DhokaDressing uid="gate" />
    </>
  );
}

export const DhokaEmblem = KalashEmblem;
export const DhokaDivider = Ornament;
