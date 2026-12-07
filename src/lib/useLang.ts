import { createContext, useContext } from "react";
import type { Locale } from "./types";

/** The language of the current /en or /ne branch of the route tree, provided by LangLayout. */
export const LangContext = createContext<Locale | undefined>(undefined);
export const useLang = () => useContext(LangContext);
