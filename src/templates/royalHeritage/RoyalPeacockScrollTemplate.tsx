/** Royal Peacock Scroll (royal-peacock-scroll): the Royal Heritage Scroll with a living peacock at the lower right. See RoyalHeritageInvitation. */
import type { WeddingData } from "@/data/weddingData";
import { RoyalHeritageInvitation } from "./RoyalHeritageInvitation";

export function RoyalPeacockScrollTemplate({ data }: { data: WeddingData }) {
  return <RoyalHeritageInvitation data={data} slug="royal-peacock-scroll" peacock />;
}
