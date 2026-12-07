import type { Locale } from "./types";

/**
 * The stationery templates live inside the invitations section: /<lang>/invitations/templates (the showroom),
 * /<lang>/invitations/templates/<slug> (one invitation) and /<lang>/invitations/templates/editor.
 */
export const stationeryPath = (lang: Locale, ...rest: string[]) => ["", lang, "invitations", "templates", ...rest].join("/");
