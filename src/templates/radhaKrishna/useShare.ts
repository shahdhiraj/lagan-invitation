import { useCallback, useState } from "react";
import { DEFAULT_WEDDING, encodeShared, type WeddingData } from "@/data/weddingData";
import { stationeryPath } from "@/lib/stationeryPaths";
import type { Locale } from "@/lib/types";

/** InvitationShare: native device sharing where it exists, a copied link otherwise, and the address shown if even that is blocked. */
export function useShare(data: WeddingData, lang: Locale, slug: string) {
  const [status, setStatus] = useState("");
  const share = useCallback(async () => {
    const text = `${data.heading}: ${data.groom.shortName} एवं ${data.bride.shortName}`;
    const same = JSON.stringify(data) === JSON.stringify(DEFAULT_WEDDING);
    const url = `${location.origin}${stationeryPath(lang, slug)}${same ? "" : `#d=${encodeShared(data)}`}`;
    let msg = "";
    try {
      if (navigator.share) {
        await navigator.share({ title: text, text, url });
        msg = "Shared";
      } else {
        await navigator.clipboard.writeText(url);
        msg = "Link copied";
      }
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        msg = "Link copied";
      } catch {
        msg = url;
      }
    }
    setStatus(msg);
    window.setTimeout(() => setStatus(""), 5000);
  }, [data, lang, slug]);
  return { share, status };
}
