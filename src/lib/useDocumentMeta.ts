import { useEffect } from "react";
import type { Locale } from "./types";

/** Updates document title, description meta tag, and <html lang> for the active route. */
export function useDocumentMeta({
  title,
  description,
  lang,
}: {
  title?: string;
  description?: string;
  lang?: Locale;
}) {
  useEffect(() => {
    if (lang) document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  useEffect(() => {
    if (!description) return;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    meta.content = description;
  }, [description]);
}
