"use client";

import React, { useEffect, useRef } from "react";
import { Map, View } from "ol";
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import OSM from "ol/source/OSM";
import { fromLonLat } from "ol/proj";
import { Style, Fill, Stroke } from "ol/style";
import { defaults as defaultControls } from "ol/control";
import KML from "ol/format/KML";
import { BASE_PATH } from "@/lib/config";
import { constrainMapViewToSources } from "@/lib/utils/map-view-constraint";

interface MapaVisualizacaoProps {
  className?: string;
  height?: string;
}

async function loadPerimetroLayer(layer: VectorLayer<VectorSource>) {
  try {
    const kmlText = await fetch(`${BASE_PATH}/api/aiuacp/shapes/aiu_perimetro_pinheiros`).then((r) => r.text());
    const features = new KML().readFeatures(kmlText, {
      dataProjection: "EPSG:4326",
      featureProjection: "EPSG:3857",
    });
    features.forEach((f) =>
      f.setStyle(
        new Style({
          fill: new Fill({ color: "rgba(194, 65, 12, 0.25)" }),
          stroke: new Stroke({ color: "rgba(194, 65, 12, 0.9)", width: 2 }),
        }),
      ),
    );
    layer.getSource()?.addFeatures(features);
  } catch (error) {
    console.error("Erro ao carregar perímetro da AIU-ACP:", error);
  }
}

const MapaVisualizacao: React.FC<MapaVisualizacaoProps> = ({
  className = "",
  height = "400px",
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const perimetroLayer = new VectorLayer({ source: new VectorSource() });

    const map = new Map({
      target: mapRef.current,
      layers: [new TileLayer({ source: new OSM() }), perimetroLayer],
      view: new View({
        center: fromLonLat([-46.737, -23.544]),
        zoom: 13,
      }),
      controls: defaultControls({ attribution: false, zoom: true, rotate: false }),
    });

    map.getControls().clear();

    loadPerimetroLayer(perimetroLayer).then(() => {
      constrainMapViewToSources(map, [perimetroLayer.getSource()!]);
    });

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setTarget(undefined);
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className={`relative w-full border border-border rounded-lg ${className}`} style={{ height }}>
      <div ref={mapRef} className="w-full h-full rounded-lg" />
      <div className="absolute bottom-3 left-3 z-10 bg-white/90 backdrop-blur-sm rounded-md shadow px-3 py-2 flex items-center gap-2 text-xs">
        <span className="inline-block w-4 h-4 rounded-sm flex-shrink-0" style={{ background: "rgba(194, 65, 12, 0.25)", border: "2px solid rgba(194, 65, 12, 0.9)" }} />
        <span className="text-gray-700 font-medium">Perímetro da AIU-ACP</span>
      </div>
    </div>
  );
};

export default MapaVisualizacao;
