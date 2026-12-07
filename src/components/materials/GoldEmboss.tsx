/**
 * Gold lettering that reads as foil pressed into paper rather than a yellow gradient: an uneven metallic fill
 * (bright band, darker body, a cool reflection) with a fine dark edge below and a bright edge above that suggest
 * a slight emboss. The same markup serves headings; the tone suits the ground it sits on.
 */
import { createElement, type CSSProperties, type ElementType, type ReactNode } from "react";

export function GoldEmboss({ children, as = "span", className, style, lang = "hi", tone = "light-ground" }: { children: ReactNode; as?: ElementType; className?: string; style?: CSSProperties; lang?: string; tone?: "light-ground" | "dark-ground" }) {
  return createElement(as, { className: `st-gold ${className ?? ""}`, "data-tone": tone, style, lang }, children);
}
