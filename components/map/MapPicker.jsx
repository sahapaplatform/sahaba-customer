"use client";
import { useEffect, useRef } from "react";
import { ACCENT, WHITE } from "../../core/theme/colors.js";
import "leaflet/dist/leaflet.css";

// خريطة (Leaflet) فيها دبوس واحد بيتسحب أو بيتحط بالضغط. البلاطات من OpenStreetMap France (مجانية وبدون مفتاح،
// وبتظهر الأسماء العربية المحلية) — سيرفر OSM العام بيخنق شبكات الموبايل، وCARTO basemaps بقى محتاج مفتاح API.
// point = مكان الدبوس، onChange({lat,lng}) بيتنادى لما العميل يحركه. لو point اتغيّر من بره (GPS) الدبوس بيتنقل.
const PIN = `<svg viewBox="0 0 24 34" width="34" height="46" xmlns="http://www.w3.org/2000/svg"><path d="M12 1C6 1 1.5 5.6 1.5 11.3 1.5 19 12 33 12 33s10.5-14 10.5-21.7C22.5 5.6 18 1 12 1z" fill="${ACCENT}" stroke="${WHITE}" stroke-width="1.6"/><circle cx="12" cy="11.3" r="4.2" fill="${WHITE}"/></svg>`;

export default function MapPicker({ point, onChange, zoom = 15, height = 300, label }) {
  const box = useRef(null);
  const st = useRef({});
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    let dead = false;
    import("leaflet").then((mod) => {
      const L = mod.default || mod;
      if (dead || !box.current || st.current.map) return;
      const map = L.map(box.current, { center: [point.lat, point.lng], zoom, zoomControl: true, attributionControl: true });
      // our own tile proxy (Supabase function `tiles`): public tile hosts get throttled on Egyptian mobile carriers.
      // If the proxy errors, switch once to OSM France directly.
      const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';
      const main = L.tileLayer("https://tarcvpgbkznnpsnyxuth.supabase.co/functions/v1/tiles/{z}/{x}/{y}.png", { maxZoom: 19, attribution }).addTo(map);
      let fell = false;
      main.on("tileerror", () => {
        if (fell) return;
        fell = true;
        map.removeLayer(main);
        L.tileLayer("https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", { maxZoom: 19, subdomains: "abc", attribution }).addTo(map);
      });
      const icon = L.divIcon({ html: PIN, className: "map-pin", iconSize: [34, 46], iconAnchor: [17, 44] });
      const marker = L.marker([point.lat, point.lng], { draggable: true, icon, keyboard: false }).addTo(map);
      const emit = (ll) => cb.current && cb.current({ lat: ll.lat, lng: ll.lng });
      marker.on("dragend", () => emit(marker.getLatLng()));
      map.on("click", (e) => { marker.setLatLng(e.latlng); emit(e.latlng); });
      st.current = { map, marker };
      setTimeout(() => map.invalidateSize(), 60);
    });
    return () => { dead = true; if (st.current.map) { st.current.map.remove(); st.current = {}; } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the pin moved from outside (GPS answer): move it and recentre
  useEffect(() => {
    const { map, marker } = st.current;
    if (!map || !marker) return;
    const cur = marker.getLatLng();
    if (Math.abs(cur.lat - point.lat) > 1e-6 || Math.abs(cur.lng - point.lng) > 1e-6) {
      marker.setLatLng([point.lat, point.lng]);
      map.setView([point.lat, point.lng], Math.max(map.getZoom(), zoom));
    }
  }, [point.lat, point.lng, zoom]);

  return <div ref={box} className="mapbox" style={{ height }} dir="ltr" role="application" aria-label={label || "map"} />;
}
