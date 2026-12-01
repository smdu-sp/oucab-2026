"use client";

import React, { useEffect, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import { Map, View } from "ol";
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import OSM from "ol/source/OSM";
import { fromLonLat, toLonLat } from "ol/proj";
import { Feature } from "ol";
import { Point } from "ol/geom";
import { Style, Fill, Stroke, Circle } from "ol/style";
import { defaults as defaultControls } from "ol/control";
import KML from "ol/format/KML";
import { Loader2 } from "lucide-react";
import { BASE_PATH } from "@/lib/config";
import { constrainMapViewToSources } from "@/lib/utils/map-view-constraint";
import type { FormularioAiuacpData } from "@/lib/schemas/formulario-aiuacp";

type Prefix = "entidadeCandidata" | "entidadeEleitora";

const ESTADOS_SIGLA: Record<string, string> = {
  acre: "AC", alagoas: "AL", amapa: "AP", amazonas: "AM", bahia: "BA", ceara: "CE",
  "distrito federal": "DF", "espirito santo": "ES", goias: "GO", maranhao: "MA",
  "mato grosso": "MT", "mato grosso do sul": "MS", "minas gerais": "MG", para: "PA",
  paraiba: "PB", parana: "PR", pernambuco: "PE", piaui: "PI", "rio de janeiro": "RJ",
  "rio grande do norte": "RN", "rio grande do sul": "RS", rondonia: "RO", roraima: "RR",
  "santa catarina": "SC", "sao paulo": "SP", sergipe: "SE", tocantins: "TO",
};

function semAcento(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function getEstadoSigla(nomeEstado: string): string {
  const chave = semAcento(nomeEstado.toLowerCase().trim());
  return ESTADOS_SIGLA[chave] || nomeEstado.toUpperCase().slice(0, 2);
}

function formatarCEP(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

interface MapaEnderecoAiuacpProps {
  prefix: Prefix;
}

export default function MapaEnderecoAiuacp({ prefix }: MapaEnderecoAiuacpProps) {
  const { setValue, watch } = useFormContext<FormularioAiuacpData>();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<Map | null>(null);
  const markerLayerRef = useRef<VectorLayer<VectorSource> | null>(null);
  const perimetroLayerRef = useRef<VectorLayer<VectorSource> | null>(null);
  const ignorarProximoGeocode = useRef(false);
  const [carregando, setCarregando] = useState(false);
  const [dentroPerimetro, setDentroPerimetro] = useState<boolean | null>(null);

  const logradouro = watch(`${prefix}.logradouro`);
  const numero = watch(`${prefix}.numero`);
  const bairro = watch(`${prefix}.bairro`);
  const cidade = watch(`${prefix}.cidade`);
  const uf = watch(`${prefix}.uf`);
  const cep = watch(`${prefix}.cep`);

  const addMarker = (lat: number, lon: number) => {
    if (!markerLayerRef.current) return;
    const marker = new Feature({ geometry: new Point(fromLonLat([lon, lat])) });
    marker.setStyle(
      new Style({
        image: new Circle({
          radius: 8,
          fill: new Fill({ color: "#c2410c" }),
          stroke: new Stroke({ color: "#ffffff", width: 2 }),
        }),
      }),
    );
    const source = markerLayerRef.current.getSource();
    source?.clear();
    source?.addFeature(marker);
    mapInstanceRef.current?.getView().animate({ center: fromLonLat([lon, lat]), duration: 300 });
  };

  const verificarPerimetro = async (lat: number, lon: number) => {
    try {
      const res = await fetch(`${BASE_PATH}/api/aiuacp/validacao/perimetro?lat=${lat}&lng=${lon}`);
      const data = await res.json();
      setDentroPerimetro(data.valid === true);
    } catch {
      setDentroPerimetro(null);
    }
  };

  const geocodificarReverso = async (lat: number, lon: number) => {
    setCarregando(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`,
      );
      const data = await res.json();
      if (data?.address) {
        const a = data.address;
        ignorarProximoGeocode.current = true;
        setValue(`${prefix}.logradouro`, a.road || a.pedestrian || "", { shouldValidate: true });
        setValue(`${prefix}.numero`, a.house_number || "", { shouldValidate: true });
        setValue(`${prefix}.bairro`, a.neighbourhood || a.suburb || "", { shouldValidate: true });
        setValue(`${prefix}.cidade`, a.city || a.town || a.village || "", { shouldValidate: true });
        setValue(`${prefix}.uf`, getEstadoSigla(a.state || ""), { shouldValidate: true });
        if (a.postcode) setValue(`${prefix}.cep`, formatarCEP(a.postcode), { shouldValidate: true });
      }
    } catch {
      // geocodificação reversa é só uma conveniência — falha silenciosa
    } finally {
      setCarregando(false);
    }
  };

  const geocodificar = async () => {
    if (!logradouro || !cidade) return;
    const query = [logradouro, numero, bairro, cidade, uf, cep, "Brasil"].filter(Boolean).join(", ");
    setCarregando(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(query)}`,
      );
      const data = await res.json();
      if (data?.[0]) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        addMarker(lat, lon);
        verificarPerimetro(lat, lon);
      }
    } catch {
      // geocodificação é só uma conferência visual — falha silenciosa
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    markerLayerRef.current = new VectorLayer({ source: new VectorSource() });
    perimetroLayerRef.current = new VectorLayer({ source: new VectorSource() });

    const map = new Map({
      target: mapRef.current,
      layers: [new TileLayer({ source: new OSM() }), perimetroLayerRef.current, markerLayerRef.current],
      view: new View({ center: fromLonLat([-46.737, -23.544]), zoom: 13 }),
      controls: defaultControls({ attribution: false, zoom: true, rotate: false }),
    });
    mapInstanceRef.current = map;

    (async () => {
      try {
        const kmlText = await fetch(`${BASE_PATH}/api/aiuacp/shapes/aiu_perimetro_pinheiros`).then((r) => r.text());
        const features = new KML().readFeatures(kmlText, {
          dataProjection: "EPSG:4326",
          featureProjection: "EPSG:3857",
        });
        features.forEach((f) =>
          f.setStyle(
            new Style({
              fill: new Fill({ color: "rgba(194, 65, 12, 0.2)" }),
              stroke: new Stroke({ color: "rgba(194, 65, 12, 0.9)", width: 2 }),
            }),
          ),
        );
        perimetroLayerRef.current?.getSource()?.addFeatures(features);
        if (perimetroLayerRef.current) {
          constrainMapViewToSources(map, [perimetroLayerRef.current.getSource()!]);
        }
      } catch (error) {
        console.error("Erro ao carregar perímetro da AIU-ACP:", error);
      }
    })();

    map.on("click", (event) => {
      const [lon, lat] = toLonLat(event.coordinate);
      addMarker(lat, lon);
      geocodificarReverso(lat, lon).then(() => verificarPerimetro(lat, lon));
    });

    return () => {
      map.setTarget(undefined);
      mapInstanceRef.current = null;
      markerLayerRef.current = null;
      perimetroLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Geocodificação direta: endereço digitado -> ponto no mapa (debounced).
  useEffect(() => {
    if (ignorarProximoGeocode.current) {
      ignorarProximoGeocode.current = false;
      return;
    }
    const timer = setTimeout(() => { geocodificar(); }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logradouro, numero, bairro, cidade, uf, cep]);

  return (
    <div className="relative">
      {carregando && (
        <div className="absolute top-2 right-2 z-10 bg-white rounded-lg px-2 py-1 shadow-lg flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Localizando...
        </div>
      )}

      {dentroPerimetro !== null && (
        <div className="absolute top-2 left-2 z-10 bg-white/90 backdrop-blur-sm rounded-md shadow px-3 py-1.5 text-xs font-medium"
          style={{ color: dentroPerimetro ? "#15803d" : "#b91c1c" }}>
          {dentroPerimetro ? "✓ Dentro do perímetro da AIU-ACP" : "✗ Fora do perímetro da AIU-ACP"}
        </div>
      )}

      <div ref={mapRef} className="w-full h-72 rounded-lg border" />

      <div className="absolute bottom-2 left-2 z-10 bg-white/90 backdrop-blur-sm rounded-md shadow px-3 py-1.5 text-xs text-gray-700">
        Clique no mapa para marcar o endereço, ou preencha os campos acima que o ponto aparece automaticamente.
      </div>
    </div>
  );
}
