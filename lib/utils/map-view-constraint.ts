import type { Map } from "ol";
import { View } from "ol";
import type VectorSource from "ol/source/Vector";
import { buffer, createEmpty, extend, isEmpty, type Extent } from "ol/extent";

interface ConstrainOptions {
  /** Zoom mínimo permitido (mais distante). */
  minZoom?: number;
  /** Zoom máximo permitido (mais próximo). */
  maxZoom?: number;
  /** Margem ao redor da extensão, em metros (projeção EPSG:3857). */
  bufferMeters?: number;
}

const DEFAULTS: Required<ConstrainOptions> = {
  minZoom: 12,
  maxZoom: 19,
  bufferMeters: 3000,
};

function applyConstraint(map: Map, extent: Extent, options: ConstrainOptions) {
  const { minZoom, maxZoom, bufferMeters } = { ...DEFAULTS, ...options };
  const view = map.getView();
  map.setView(
    new View({
      center: view.getCenter(),
      zoom: view.getZoom(),
      minZoom,
      maxZoom,
      extent: buffer(extent, bufferMeters),
      // Mantém apenas o centro dentro da extensão — evita o "salto"/auto-zoom
      // que o OpenLayers faz quando o viewport inteiro precisa caber no extent.
      constrainOnlyCenter: true,
    }),
  );
}

/**
 * Restringe pan/zoom à extensão combinada de fontes vetoriais já carregadas
 * (ex.: polígonos de perímetro lidos de KML), evitando que o usuário arraste/zoom
 * o mapa para fora da área relevante e gere requisições de tile desnecessárias
 * ao serviço público do OpenStreetMap.
 */
export function constrainMapViewToSources(
  map: Map,
  sources: VectorSource[],
  options: ConstrainOptions = {},
) {
  const combined = createEmpty();
  let hasData = false;
  for (const source of sources) {
    const extent = source.getExtent();
    if (!isEmpty(extent)) {
      extend(combined, extent);
      hasData = true;
    }
  }
  if (!hasData) return;
  applyConstraint(map, combined, options);
}

/**
 * Restringe pan/zoom a uma área ao redor de um ponto fixo (coordenada já
 * projetada, ex. saída de `fromLonLat`). Útil para mapas de local único.
 */
export function constrainMapViewToPoint(
  map: Map,
  coordinate: [number, number],
  options: ConstrainOptions = {},
) {
  const extent: Extent = [coordinate[0], coordinate[1], coordinate[0], coordinate[1]];
  applyConstraint(map, extent, options);
}
