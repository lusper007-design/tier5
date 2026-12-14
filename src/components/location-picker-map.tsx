import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { validPoint } from "@/lib/proposal-form-helpers";
import { useTranslation } from "@/lib/i18n-provider";

export default function LocationPickerMap({
  lat,
  lng,
  communityName,
  onChange,
}: {
  lat: number;
  lng: number;
  communityName: string;
  onChange: (a: number, b: number) => void;
}) {
  const { t } = useTranslation();
  const node = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pin = useRef<L.Marker | null>(null);
  const change = useRef(onChange);
  change.current = onChange;
  useEffect(() => {
    if (!node.current) return;
    const m = L.map(node.current, { minZoom: 2 }).setView([0, 0], 2);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }).addTo(m);
    const marker = L.marker([0, 0], {
      draggable: true,
      icon: L.divIcon({
        html: '<div style="border:3px solid white;border-radius:50%;background:#176534;width:22px;height:22px;box-shadow:0 1px 5px #444"></div>',
        iconSize: [22, 22],
        className: "",
      }),
    });
    const select = (point: L.LatLng) => {
      const p = point.wrap();
      if (validPoint(p.lat, p.lng)) change.current(+p.lat.toFixed(6), +p.lng.toFixed(6));
    };
    m.on("click", (e) => select(e.latlng));
    marker.on("dragend", () => select(marker.getLatLng()));
    map.current = m;
    pin.current = marker;
    return () => {
      m.remove();
      map.current = null;
      pin.current = null;
    };
  }, []);
  useEffect(() => {
    const m = map.current,
      marker = pin.current;
    if (!m || !marker) return;
    if (!validPoint(lat, lng)) {
      marker.remove();
      return;
    }
    const zoom = m.hasLayer(marker) ? m.getZoom() : Math.max(m.getZoom(), 10);
    marker.setLatLng([lat, lng]).addTo(m);
    m.setView([lat, lng], zoom, { animate: false });
  }, [lat, lng]);
  return (
    <div className="overflow-hidden rounded-lg border">
      <div
        ref={node}
        aria-label={communityName || t("wizard.s4.community")}
        className="h-64 w-full z-0"
      />
      <p className="p-2 text-xs">
        {t("wizard.map")} {validPoint(lat, lng) ? [lat, lng].join(", ") : "—"}
      </p>
    </div>
  );
}
