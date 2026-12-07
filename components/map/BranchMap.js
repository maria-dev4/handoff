"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";

const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const BANGLADESH_CENTER = [23.685, 90.3563];
const BANGLADESH_ZOOM = 7;

function popupFor(branch) {
  const wrapper = document.createElement("div");
  const name = document.createElement("p");
  name.className = "text-sm font-semibold text-body";
  name.textContent = branch.name;

  const meta = document.createElement("p");
  meta.className = "mt-0.5 text-xs text-muted";
  meta.textContent = `${branch.code} · ${branch.district}, ${branch.division}`;

  wrapper.append(name, meta);

  if (branch.approximate) {
    const note = document.createElement("p");
    note.className = "mt-1 text-[11px] text-muted";
    note.textContent = "Approximate area location";
    wrapper.append(note);
  }

  return wrapper;
}

export default function BranchMap({
  branches = [],
  selectedId = null,
  onSelect,
  className,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const leafletRef = useRef(null);
  const layerRef = useRef(null);
  const markersRef = useRef(new Map());
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let disposed = false;

    import("leaflet").then((module) => {
      const L = module.default ?? module;

      if (disposed || !containerRef.current) {
        return;
      }

      const map = L.map(containerRef.current, {
        scrollWheelZoom: false,
      }).setView(BANGLADESH_CENTER, BANGLADESH_ZOOM);

      L.tileLayer(TILE_URL, {
        maxZoom: 18,
        attribution: TILE_ATTRIBUTION,
      }).addTo(map);

      mapRef.current = map;
      leafletRef.current = L;
      setReady(true);
    });

    return () => {
      disposed = true;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      layerRef.current = null;
      markersRef.current = new Map();
    };
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }

    const L = leafletRef.current;
    const map = mapRef.current;

    if (!L || !map) {
      return;
    }

    if (layerRef.current) {
      layerRef.current.remove();
    }

    const layer = L.layerGroup().addTo(map);
    layerRef.current = layer;
    markersRef.current = new Map();

    for (const branch of branches) {
      if (branch.lat == null || branch.lng == null) {
        continue;
      }

      const marker = L.marker([branch.lat, branch.lng], {
        title: branch.name,
        icon: L.divIcon({
          className: "",
          html: '<span class="branch-pin"></span>',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
          popupAnchor: [0, -10],
        }),
      });

      marker.bindPopup(popupFor(branch), {
        closeButton: false,
        offset: [0, -4],
      });
      marker.on("click", () => onSelectRef.current?.(branch.id));
      marker.addTo(layer);
      markersRef.current.set(branch.id, marker);
    }

    if (branches.length > 1) {
      const bounds = L.latLngBounds(
        branches.map((branch) => [branch.lat, branch.lng]),
      );
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
    } else if (branches.length === 1) {
      map.setView([branches[0].lat, branches[0].lng], BANGLADESH_ZOOM);
    }
  }, [ready, branches]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    const map = mapRef.current;
    const markers = markersRef.current;

    if (!map) {
      return;
    }

    for (const [id, marker] of markers) {
      const pin = marker.getElement()?.querySelector(".branch-pin");
      pin?.classList.toggle("is-active", id === selectedId);
    }

    const active = selectedId ? markers.get(selectedId) : null;

    if (active && map) {
      map.flyTo(
        active.getLatLng(),
        Math.max(map.getZoom(), 11),
        { duration: 0.6 },
      );
      active.openPopup();
    }
  }, [ready, branches, selectedId]);

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Map of active Handoff branches across Bangladesh"
      className={className}
    />
  );
}
