// Fotos del satélite GOES-19 (GeoColor) de las últimas 24 horas, de dos fuentes:
//  - NASA GIBS (por defecto): la misma imagen de NOAA ya proyectada en latitud/longitud,
//    así que se puede pedir cualquier recorte, por ejemplo centrado en Lima. Llega con 1-2 h de retraso.
//  - NOAA (?fuente=noaa): recortes fijos (norte de Sudamérica), más recientes (10-20 min).
// Las imágenes se piden directo a cada servidor desde el navegador; aquí solo devolvemos la lista.
import { getText, send, fail } from "./_util.js";

const CAPS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0";
const CAPA = "GOES-East_ABI_GeoColor";
const NOAA = "https://cdn.star.nesdis.noaa.gov/GOES19/ABI/SECTOR/nsa/GEOCOLOR/";

export default async function handler(req, res) {
  try {
    const desde = Date.now() - 25 * 3600e3;
    const fuente = new URL(req.url, "http://x").searchParams.get("fuente");
    send(res, fuente === "noaa" ? await noaa(desde) : await gibs(desde), 1 / 6);
  } catch (err) {
    fail(res, err);
  }
}

async function gibs(desde) {
  const xml = await getText(CAPS);
  const i = xml.indexOf(`<Name>${CAPA}</Name>`);
  if (i < 0) throw new Error("capa no encontrada");
  const dim = xml.slice(i, i + 400000).match(/<Dimension name="time"[^>]*>([^<]*)<\/Dimension>/);
  if (!dim) throw new Error("sin horas");
  // formato: inicio/fin/PT10M separados por comas
  const horas = [];
  for (const rango of dim[1].split(",")) {
    const [a, b, paso] = rango.trim().split("/");
    const fin = Date.parse(b);
    if (fin < desde) continue;
    const step = (+(paso.match(/PT(\d+)M/) || [0, 10])[1]) * 60e3;
    for (let t = Date.parse(a); t <= fin; t += step) if (t >= desde) horas.push(iso(t));
  }
  return { capa: CAPA, horas };
}

// NOAA nombra cada foto con la hora de captura: AAAADDDHHMM (año, día del año, hora y minuto UTC)
async function noaa(desde) {
  const html = await getText(NOAA);
  const codigos = [...new Set([...html.matchAll(/href="(\d{11})_GOES19-ABI-nsa-GEOCOLOR-900x540\.jpg"/g)].map((m) => m[1]))].sort();
  const frames = codigos
    .map((k) => ({ k, t: Date.UTC(+k.slice(0, 4), 0, 1, +k.slice(7, 9), +k.slice(9, 11)) + (+k.slice(4, 7) - 1) * 864e5 }))
    .filter((f) => f.t >= desde)
    .map((f) => ({ k: f.k, t: iso(f.t) }));
  return { base: NOAA, frames };
}

function iso(t) {
  return new Date(t).toISOString().replace(".000", "");
}
