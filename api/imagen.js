// Proxy con caché para imágenes de NOAA (dominio público).
// Uso: /api/imagen?id=sst | pacifico  (el satélite se anima desde /api/satelite)
const FUENTES = {
  // Anomalía diaria de temperatura del mar, mundial (NOAA Coral Reef Watch)
  sst: { url: "https://coralreefwatch.noaa.gov/data_current/5km/v3.1_op/daily/png/ct5km_ssta_v3.1_global_current.png", horas: 6 },
  // Temperatura y anomalía semanal del Pacífico tropical (NOAA CPC)
  pacifico: { url: "https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_update/sstweek_c.gif", horas: 12 },
};

export default async function handler(req, res) {
  const id = new URL(req.url, "http://x").searchParams.get("id");
  const f = FUENTES[id];
  if (!f) {
    res.statusCode = 404;
    return res.end("imagen desconocida");
  }
  try {
    const r = await fetch(f.url, { headers: { "User-Agent": "Mozilla/5.0 (fenomenodelnino)" } });
    if (!r.ok) throw new Error(r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader("Content-Type", r.headers.get("content-type") || "image/png");
    res.setHeader("Cache-Control", `public, s-maxage=${Math.round(f.horas * 3600)}, stale-while-revalidate=86400`);
    if (r.headers.get("last-modified")) res.setHeader("X-Source-Modified", r.headers.get("last-modified"));
    res.statusCode = 200;
    res.end(buf);
  } catch (err) {
    res.setHeader("Cache-Control", "public, s-maxage=120");
    res.statusCode = 502;
    res.end("no disponible");
  }
}
