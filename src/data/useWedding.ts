import { hasStoredWedding, useStoredWedding, type WeddingData } from "./weddingData";
import { demoWeddingFor } from "./demoWedding";
import { useLang } from "@/lib/useLang";

/**
 * The wedding to show: the host's own saved details if there are any, otherwise the demonstration wedding for the page language (and template).
 * Saved details are never replaced by a demo; changing the language changes only the demo.
 */
export function useWeddingData(slug?: string): WeddingData {
  const stored = useStoredWedding();
  const lang = useLang() ?? "en";
  return hasStoredWedding() ? stored : demoWeddingFor(lang, slug);
}
