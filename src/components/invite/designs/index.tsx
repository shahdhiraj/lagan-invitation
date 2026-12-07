/**
 * The artwork of every design, looked up by id. All server components: the gate artwork carries no state,
 * it just reacts to `data-stage` / `data-open` on an ancestor through invite.css, so a visitor only
 * downloads the markup of the design they are looking at.
 */
import type { ComponentType } from "react";
import type { InviteDesign } from "../../../lib/types";
import "../invite.css";
import {
  ButterflyAmbient, EmberAmbient, GarlandPetalAmbient, HimalAmbient, IvoryPetalAmbient, LanternAmbient, LeafAmbient,
  MandalaAmbient, MarigoldAmbient, PondAmbient, RosePetalAmbient, SparkleAmbient,
} from "./ambient";
import { AgniDivider, AgniEmblem, AgniGate } from "./agni";
import { SaubhagyaDivider, SaubhagyaEmblem, SaubhagyaGate } from "./saubhagya";
import { ShreeDivider, ShreeEmblem, ShreeGate } from "./shree";
import { RajMahalDivider, RajMahalEmblem, RajMahalGate } from "./rajmahal";
import { SaptapadiDivider, SaptapadiEmblem, SaptapadiGate } from "./saptapadi";
import { SindoorDivider, SindoorEmblem, SindoorGate } from "./sindoor";
import { BagainchaDivider, BagainchaEmblem, BagainchaGate } from "./bagaincha";
import { DhokaDivider, DhokaEmblem, DhokaGate } from "./dhoka";
import { DiyoDivider, DiyoEmblem, DiyoGate } from "./diyo";
import { DurbarDivider, DurbarEmblem, DurbarGate } from "./durbar";
import { EnvelopeDivider, EnvelopeEmblem, EnvelopeGate } from "./envelope";
import { GulabiDivider, GulabiEmblem, GulabiGate } from "./gulabi";
import { HimalDivider, HimalEmblem, HimalGate } from "./himal";
import { JaimalaDivider, JaimalaEmblem, JaimalaGate } from "./jaimala";
import { KamalDivider, KamalEmblem, KamalGate } from "./kamal";
import { MandalaDivider, MandalaEmblem, MandalaGate } from "./mandala";
import { MehendiDivider, MehendiEmblem, MehendiGate } from "./mehendi";
import { PhuldwarDivider, PhuldwarEmblem, PhuldwarGate } from "./phuldwar";
import { ReshamDivider, ReshamEmblem, ReshamGate } from "./resham";
import type { GateProps } from "./util";

type Decor = ComponentType<{ className?: string }>;

export type DesignArt = {
  /** The tappable artwork on the closed gate. */
  Gate: ComponentType<GateProps>;
  /** The round mark at the top of the card. */
  Emblem: Decor;
  /** The thin rule between sections of the card. */
  Divider: Decor;
  /** Slow motion behind the page, if the design has any. */
  Ambient: ComponentType | null;
};

export const ART: Record<InviteDesign, DesignArt> = {
  dhoka: { Gate: DhokaGate, Emblem: DhokaEmblem, Divider: DhokaDivider, Ambient: null },
  envelope: { Gate: EnvelopeGate, Emblem: EnvelopeEmblem, Divider: EnvelopeDivider, Ambient: SparkleAmbient },
  himal: { Gate: HimalGate, Emblem: HimalEmblem, Divider: HimalDivider, Ambient: HimalAmbient },
  diyo: { Gate: DiyoGate, Emblem: DiyoEmblem, Divider: DiyoDivider, Ambient: LanternAmbient },
  kamal: { Gate: KamalGate, Emblem: KamalEmblem, Divider: KamalDivider, Ambient: PondAmbient },
  mandala: { Gate: MandalaGate, Emblem: MandalaEmblem, Divider: MandalaDivider, Ambient: MandalaAmbient },
  mehendi: { Gate: MehendiGate, Emblem: MehendiEmblem, Divider: MehendiDivider, Ambient: LeafAmbient },
  gulabi: { Gate: GulabiGate, Emblem: GulabiEmblem, Divider: GulabiDivider, Ambient: RosePetalAmbient },
  phuldwar: { Gate: PhuldwarGate, Emblem: PhuldwarEmblem, Divider: PhuldwarDivider, Ambient: MarigoldAmbient },
  durbar: { Gate: DurbarGate, Emblem: DurbarEmblem, Divider: DurbarDivider, Ambient: IvoryPetalAmbient },
  jaimala: { Gate: JaimalaGate, Emblem: JaimalaEmblem, Divider: JaimalaDivider, Ambient: GarlandPetalAmbient },
  bagaincha: { Gate: BagainchaGate, Emblem: BagainchaEmblem, Divider: BagainchaDivider, Ambient: ButterflyAmbient },
  resham: { Gate: ReshamGate, Emblem: ReshamEmblem, Divider: ReshamDivider, Ambient: SparkleAmbient },
  agni: { Gate: AgniGate, Emblem: AgniEmblem, Divider: AgniDivider, Ambient: EmberAmbient },
  saptapadi: { Gate: SaptapadiGate, Emblem: SaptapadiEmblem, Divider: SaptapadiDivider, Ambient: EmberAmbient },
  sindoor: { Gate: SindoorGate, Emblem: SindoorEmblem, Divider: SindoorDivider, Ambient: SparkleAmbient },
  saubhagya: { Gate: SaubhagyaGate, Emblem: SaubhagyaEmblem, Divider: SaubhagyaDivider, Ambient: MarigoldAmbient },
  shree: { Gate: ShreeGate, Emblem: ShreeEmblem, Divider: ShreeDivider, Ambient: EmberAmbient },
  rajmahal: { Gate: RajMahalGate, Emblem: RajMahalEmblem, Divider: RajMahalDivider, Ambient: MarigoldAmbient },
};
