// Fecha más reciente de cada capa del mapa de NASA GIBS (lluvia, mar, calor en tierra).
// Las teselas se piden directo a GIBS desde el navegador; aquí solo decimos qué fecha pedir.
import { getText, send, fail } from "./_util.js";

const CAPS = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml";
export const CAPAS = {
  mar: "GHRSST_L4_MUR_Sea_Surface_Temperature",
  lluvia: "IMERG_Precipitation_Rate_30min",
  calor: "MODIS_Terra_L3_Land_Surface_Temp_8Day_Day",
};

export default async function handler(req, res) {
  try {
    const xml = await getText(CAPS);
    const out = {};
    for (const [k, capa] of Object.entries(CAPAS)) {
      const i = xml.indexOf(`<ows:Identifier>${capa}</ows:Identifier>`);
      if (i < 0) continue;
      const bloque = xml.slice(i, xml.indexOf("</Layer>", i));
      const fecha = (bloque.match(/<Default>([^<]+)<\/Default>/) || [])[1];
      const matriz = (bloque.match(/<TileMatrixSet>([^<]+)<\/TileMatrixSet>/) || [])[1];
      if (fecha && matriz) out[k] = { capa, fecha, matriz, zoom: +matriz.replace(/\D+/g, "") };
    }
    if (!Object.keys(out).length) throw new Error("sin capas");
    send(res, out, 1 / 2);
  } catch (err) {
    fail(res, err);
  }
}
