import { createContext, useContext } from "react";

export const GuestContext = createContext<string>("");
/** The guest name from a personal link (?to=…), or "" for the general link. */
export const useGuestName = () => useContext(GuestContext);
