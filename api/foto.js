// Fotos del satélite pasadas por nuestro servidor para poder guardarlas en caché.
// NASA GIBS responde con "no-store", así que el navegador las volvía a bajar en cada visita.
// Una foto de una hora ya pasada nunca cambia: la guardamos un año en el CDN y en el navegador.
// Uso:
//   /api/foto?v=lima&t=2026-10-22T15:00:00Z&w=1050   (NASA GIBS, recorte por vista)
//   /api/foto?k=20262951550&s=900x540                (NOAA, sector norte de Sudamérica)
// Solo acepta vistas, tamaños y horas conocidas, para no ser un proxy abierto.

const GIBS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&CRS=EPSG:4326&FORMAT=image/jpeg&LAYERS=GOES-East_ABI_GeoColor";
const NOAA = "https://cdn.star.nesdis.noaa.gov/GOES19/ABI/SECTOR/nsa/GEOCOLOR/";

// mismos recortes que VISTAS en index.html (sur, oeste, norte, este)
const VISTAS = {
  lima: [-16, -83, -8, -71],
  piura: [-9, -86, -1, -74],
  arequipa: [-20.5, -78, -12.5, -66],
  peru: [-19, -82.5, 0.5, -67.5],
};
const ANCHOS = [600, 900, 1050, 1800];
const TAMANOS = ["450x270", "900x540", "1800x1080"];

export default async function handler(req, res) {
  const q = new URL(req.url, "http://x").searchParams;
  const origen = q.has("k") ? noaa(q) : gibs(q);
  if (!origen) {
    res.statusCode = 400;
    return res.end("parámetros no válidos");
  }
  try {
    const r = await fetch(origen, { headers: { "User-Agent": "Mozilla/5.0 (fenomenodelnino)" } });
    const tipo = r.headers.get("content-type") || "";
    // GIBS devuelve XML con estado 200 cuando algo falla; eso no se guarda
    if (!r.ok || !tipo.startsWith("image/")) throw new Error(r.status + " " + tipo);
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader("Content-Type", tipo);
    res.setHeader("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable");
    res.statusCode = 200;
    res.end(buf);
  } catch (err) {
    res.setHeader("Cache-Control", "public, s-maxage=60");
    res.statusCode = 502;
    res.end("no disponible");
  }
}

function gibs(q) {
  const b = VISTAS[q.get("v")], w = +q.get("w"), t = q.get("t") || "";
  if (!b || !ANCHOS.includes(w) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:00Z$/.test(t)) return null;
  const edad = Date.now() - Date.parse(t);
  if (!(edad > 0 && edad < 3 * 864e5)) return null;
  const h = Math.round((w * (b[2] - b[0])) / (b[3] - b[1]));
  return `${GIBS}&TIME=${t}&BBOX=${b.join(",")}&WIDTH=${w}&HEIGHT=${h}`;
}

function noaa(q) {
  const k = q.get("k") || "", s = q.get("s");
  if (!/^\d{11}$/.test(k) || !TAMANOS.includes(s)) return null;
  return `${NOAA}${k}_GOES19-ABI-nsa-GEOCOLOR-${s}.jpg`;
}
