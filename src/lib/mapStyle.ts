import type { StyleSpecification } from "maplibre-gl"

/**
 * Default map: OpenStreetMap's public raster tiles, with attribution. Fine
 * for development and light use; OSM's tile policy asks heavy users to move
 * to a tile provider.
 */
const OSM_RASTER: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
}

/**
 * The map style every map uses. Set VITE_MAP_STYLE_URL to a MapLibre style
 * JSON URL from a tile provider (for example MapTiler or Stadia Maps) to swap
 * tiles; the provider's style carries its own attribution. Unset = OSM.
 */
export const MAP_STYLE: StyleSpecification | string =
  import.meta.env.VITE_MAP_STYLE_URL?.trim() || OSM_RASTER
