/** Royal Heritage Scroll (royal-heritage-scroll): the engraved royal scroll in its animated mandala room. See RoyalHeritageInvitation. */
import type { WeddingData } from "@/data/weddingData";
import { RoyalHeritageInvitation } from "./RoyalHeritageInvitation";

export function RoyalHeritageScrollTemplate({ data }: { data: WeddingData }) {
  return <RoyalHeritageInvitation data={data} slug="royal-heritage-scroll" peacock={false} />;
}
