import { plannerText, type PlannerKey } from "@/i18n/planner";
import { canWrite } from "@/planner/permissions";
import { label } from "@/planner/labels";
import type { Collections, Kind, Member, MemberRole, Wedding } from "@/planner/types";
import type { Locale } from "@/lib/types";
import type { WeddingDocument } from "@/planner/documents";
import type { Workbench } from "../RecordManager";

/** what every My Wedding section is given */
export type SectionProps = {
  bench: Workbench;
  wedding: Wedding;
  role: MemberRole;
  items: Collections;
  members: Member[];
  /** the files this role may see */
  documents: WeddingDocument[];
  go: (section: string) => void;
};

export const can = (p: SectionProps, kind: Kind) => canWrite(p.role, kind);

/** select options for stored codes whose names are in the planner's words, e.g. gs_pending */
export const coded = (lang: Locale, prefix: string, values: readonly string[]): [string, string][] => values.map((v) => [v, plannerText(lang)[`${prefix}${v}` as PlannerKey] ?? v]);
/** select options for codes named in planner/labels */
export const labelled = (lang: Locale, group: Parameters<typeof label>[0], values: readonly string[]): [string, string][] => values.map((v) => [v, label(group, v, lang)]);
