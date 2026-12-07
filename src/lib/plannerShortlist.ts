/** "Save to My Wedding" from a public page: adds the venue or vendor to the signed-in couple's own plan. */
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAccount } from "./account";
import { weddingApi } from "./plannerApi";

export type KeepResult = "saved" | "already" | "no_plan" | "signin" | "failed";

export function useKeepVendor(lang: string) {
  const acc = useAccount();
  const navigate = useNavigate();
  return useCallback(
    async (vendorSlug: string, name: string): Promise<KeepResult> => {
      if (acc?.source !== "api" || acc.role !== "client") {
        navigate(`/${lang}/sign-in?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return "signin";
      }
      try {
        const ws = await weddingApi.load();
        if (!ws.wedding || !ws.items) return "no_plan";
        if (ws.items.shortlist.some((x) => x.vendorSlug === vendorSlug)) return "already";
        await weddingApi.add(ws.wedding.id, "shortlist", { vendorSlug, name });
        return "saved";
      } catch {
        return "failed";
      }
    },
    [acc, navigate, lang],
  );
}
