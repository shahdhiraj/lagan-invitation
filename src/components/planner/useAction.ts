import { plannerText } from "@/i18n/planner";
import type { Locale } from "@/lib/types";
import { errorText } from "./util";

/** runs an admin change, reloads the list, and says what happened */
export function useAction(lang: Locale, onToast: (m: string) => void, reload: () => void) {
  return async (run: () => Promise<unknown>) => {
    try {
      await run();
      onToast(plannerText(lang).saved);
      reload();
    } catch (e) {
      onToast(errorText(e, lang));
    }
  };
}
