import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";

export type MapPin = { slug: string; name: string; sub: string; price: string; lat: number; lng: number };

/** Loaded only when the user opens the Map tab, so the map library never costs list-view users anything. */
export function MapView({ pins, lang }: { pins: MapPin[]; lang: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: import("maplibre-gl").Map | undefined;
    let cancelled = false;
    (async () => {
      const maplibregl = await import("maplibre-gl");
      if (cancelled || !ref.current) return;
      maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
      const m = new maplibregl.Map({
        container: ref.current,
        style: {
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution: "© OpenStreetMap contributors",
            },
          },
          layers: [{ id: "osm", type: "raster", source: "osm" }],
        },
        center: [84.12, 28.39],
        zoom: 6,
        cooperativeGestures: true,
      });
      map = m;
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

      const bounds = new maplibregl.LngLatBounds();
      for (const p of pins) {
        const el = document.createElement("div");
        el.innerHTML = `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#a8231b;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)"></div>`;
        const popup = new maplibregl.Popup({ offset: 24 }).setDOMContent(popupContent(p, lang));
        new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([p.lng, p.lat]).setPopup(popup).addTo(m);
        bounds.extend([p.lng, p.lat]);
      }
      if (pins.length) m.fitBounds(bounds, { padding: 60, maxZoom: 13, duration: 0 });
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [pins, lang]);

  return <div ref={ref} className="h-[70vh] min-h-[420px] w-full overflow-hidden rounded-2xl border border-line" />;
}

function popupContent(p: MapPin, lang: string): HTMLElement {
  const wrap = document.createElement("div");
  const a = document.createElement("a");
  a.href = `/${lang}/v/${p.slug}`;
  a.textContent = p.name;
  a.style.cssText = "font-weight:700;font-size:15px;color:#1f1a17;text-decoration:underline";
  const sub = document.createElement("div");
  sub.textContent = p.sub;
  sub.style.cssText = "color:#62564e;font-size:13px";
  const price = document.createElement("div");
  price.textContent = p.price;
  price.style.cssText = "color:#a8231b;font-weight:600;font-size:13px;margin-top:2px";
  wrap.append(a, sub, price);
  return wrap;
}
