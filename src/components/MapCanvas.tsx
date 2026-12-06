"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import tegalBoundary from "@/data/tegal-boundary.json";
import { formatDistance } from "@/lib/geo";
import { POICategory, POIItem } from "@/types/lokacuan";

interface MapCanvasProps {
  lat: number;
  lng: number;
  radius: number;
  pois: POIItem[];
  visibleLayers: Record<POICategory, boolean>;
  focusedPoiId: string | null;
  onLocationSelect: (lat: number, lng: number) => void;
}

const LAYER_STYLES: Record<
  POICategory,
  { bg: string; ring: string; label: string; symbol: string }
> = {
  education: {
    bg: "#2563eb",
    ring: "rgba(37, 99, 235, 0.18)",
    label: "Pendidikan",
    symbol: "🎓",
  },
  office_public: {
    bg: "#6366f1",
    ring: "rgba(99, 102, 241, 0.18)",
    label: "Perkantoran & Publik",
    symbol: "🏢",
  },
  crowd_hub: {
    bg: "#d97706",
    ring: "rgba(217, 119, 6, 0.18)",
    label: "Keramaian",
    symbol: "★",
  },
  competitor: {
    bg: "#e11d48",
    ring: "rgba(225, 29, 72, 0.18)",
    label: "Kompetitor",
    symbol: "!",
  },
};

function createCenterIcon() {
  return L.divIcon({
    className: "",
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `
      <div class="lokacuan-center-pin" title="Geser pin ini untuk pindah titik lokasi">
        <div class="lokacuan-center-pin-ring"></div>
        <div class="lokacuan-center-pin-dot">
          <div style="width:7px;height:7px;border-radius:9999px;background:#ffffff;"></div>
        </div>
      </div>
    `,
  });
}

function createPoiIcon(category: POICategory, isFocused: boolean) {
  const cfg = LAYER_STYLES[category];
  const size = isFocused ? 34 : 26;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${cfg.bg};
        color:#ffffff;
        font-weight:800;
        border:${isFocused ? "3px solid #0f172a" : "2.5px solid #ffffff"};
        box-shadow:0 4px 12px rgba(15,23,42,0.22), 0 0 0 ${isFocused ? "5px" : "0px"} ${cfg.ring};
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:${isFocused ? "14px" : "11px"};
        transition:all 0.15s ease;
      ">${cfg.symbol}</div>
    `,
  });
}

export default function MapCanvas({
  lat,
  lng,
  radius,
  pois,
  visibleLayers,
  focusedPoiId,
  onLocationSelect,
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const poiLayerRef = useRef<L.LayerGroup | null>(null);
  const poiMarkersMapRef = useRef<Map<string, L.Marker>>(new Map());
  const onSelectRef = useRef(onLocationSelect);

  onSelectRef.current = onLocationSelect;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 14,
      minZoom: 12,
      maxBounds: [
        [-6.95, 109.04],
        [-6.81, 109.21],
      ],
      maxBoundsViscosity: 0.75,
      zoomControl: false,
    });

    // Place zoom control at bottom-left so it never collides with the right Result Sheet
    L.control.zoom({ position: "bottomleft" }).addTo(map);

    // 100% free OpenStreetMap tiles (no API key or watermark)
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    // Soft dark mask outside Kota Tegal so active coverage area pops out clearly
    const coords = (tegalBoundary as {
      geometry: { coordinates: number[][][] };
    }).geometry.coordinates[0];
    const tegalLatLngs: [number, number][] = coords.map(([lon, la]) => [la, lon]);
    const worldMask: [number, number][] = [
      [-90, -180],
      [-90, 180],
      [90, 180],
      [90, -180],
    ];

    L.polygon([worldMask, tegalLatLngs], {
      interactive: false,
      stroke: false,
      fillColor: "#0f172a",
      fillOpacity: 0.18,
    }).addTo(map);

    // Emerald green coverage highlight for Kota Tegal administrative boundary
    L.polygon(tegalLatLngs, {
      interactive: false,
      color: "#059669",
      weight: 2.5,
      dashArray: "6 4",
      fillColor: "#10b981",
      fillOpacity: 0.13,
    }).addTo(map);

    const circle = L.circle([lat, lng], {
      radius,
      color: "#059669",
      weight: 2,
      dashArray: "6 6",
      fillColor: "#10b981",
      fillOpacity: 0.11,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: createCenterIcon(),
      zIndexOffset: 1000,
    }).addTo(map);

    marker.bindTooltip("Geser pin atau klik peta", {
      direction: "top",
      offset: [0, -16],
    });

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onSelectRef.current(pos.lat, pos.lng);
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      onSelectRef.current(e.latlng.lat, e.latlng.lng);
    });

    const poiGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    markerRef.current = marker;
    circleRef.current = circle;
    poiLayerRef.current = poiGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
      poiLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    const circle = circleRef.current;
    if (!map || !marker || !circle) return;

    marker.setLatLng([lat, lng]);
    circle.setLatLng([lat, lng]);
    circle.setRadius(radius);

    const targetZoom = radius <= 300 ? 16 : radius <= 500 ? 15 : 14;
    map.flyTo([lat, lng], targetZoom, {
      duration: 0.6,
    });
  }, [lat, lng, radius]);

  useEffect(() => {
    const layerGroup = poiLayerRef.current;
    if (!layerGroup) return;

    layerGroup.clearLayers();
    poiMarkersMapRef.current.clear();

    for (const poi of pois) {
      if (!visibleLayers[poi.category]) continue;

      const isFocused = poi.id === focusedPoiId;
      const cfg = LAYER_STYLES[poi.category];

      const m = L.marker([poi.lat, poi.lng], {
        icon: createPoiIcon(poi.category, isFocused),
        zIndexOffset: isFocused ? 900 : 100,
      });

      m.bindPopup(`
        <div style="min-width:190px;font-family:inherit;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
            <span style="display:inline-block;padding:2px 8px;border-radius:9999px;font-size:10px;font-weight:700;color:#fff;background:${cfg.bg};">
              ${poi.subcategory}
            </span>
            <span style="font-size:11px;color:#64748b;font-weight:700;">${formatDistance(poi.distance)}</span>
          </div>
          <div style="font-size:13px;font-weight:700;color:#0f172a;line-height:1.35;">${poi.name}</div>
          ${poi.address ? `<div style="font-size:11px;color:#475569;margin-top:3px;">${poi.address}</div>` : ""}
        </div>
      `);

      m.addTo(layerGroup);
      poiMarkersMapRef.current.set(poi.id, m);
    }
  }, [pois, visibleLayers, focusedPoiId]);

  useEffect(() => {
    if (!focusedPoiId || !mapRef.current) return;
    const marker = poiMarkersMapRef.current.get(focusedPoiId);
    if (marker) {
      const pos = marker.getLatLng();
      mapRef.current.panTo(pos, { animate: true });
      marker.openPopup();
    }
  }, [focusedPoiId]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full select-none"
      aria-label="Peta interaktif analisis lokasi LokaCuan"
    />
  );
}
