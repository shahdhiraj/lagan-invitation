// MapLibre loads its web worker by URL. Bundlers rewrite the library's own path, so we serve
// the worker from public/ and point MapLibre at it (see src/components/MapView.tsx).
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync(new URL("../public/maplibre/", import.meta.url), { recursive: true });
copyFileSync(
  new URL("../node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url),
  new URL("../public/maplibre/maplibre-gl-worker.mjs", import.meta.url),
);
