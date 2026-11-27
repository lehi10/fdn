// Guarda en el historial los cortes de todas las ciudades. Vercel lo llama una vez al día (vercel.json → crons),
// por si nadie visitó alguna ciudad; el resto del tiempo el historial se llena con las visitas a /api/region.
import REGIONES from "./_regiones.json" with { type: "json" };
import { leerServicios, paraGuardar } from "./region.js";
import { guardar, hayAlmacen } from "./_almacen.js";

export default async function handler(req, res) {
  // con CRON_SECRET configurado, solo Vercel puede llamarlo
  if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    res.statusCode = 401;
    return res.end("no autorizado");
  }
  res.setHeader("Cache-Control", "no-store");
  if (!hayAlmacen) {
    res.statusCode = 200;
    return res.end("sin almacén configurado");
  }
  const hecho = {};
  for (const [id, R] of Object.entries(REGIONES)) {
    if (id.startsWith("_")) continue;
    try {
      const cortes = paraGuardar(await leerServicios(R));
      await guardar(id, cortes);
      hecho[id] = cortes.length;
    } catch (err) {
      hecho[id] = "error: " + err.message;
    }
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(hecho));
}
