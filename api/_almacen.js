// Historial de cortes: cada corte que vemos se guarda para poder contar cuántos hubo.
// En Vercel usa Upstash Redis (Marketplace de Vercel); la integración crea KV_REST_API_URL y KV_REST_API_TOKEN.
// En la computadora, con FDN_ALMACEN=archivo, guarda en data/historial-local.json para probar.
// Sin ninguna de las dos, no guarda nada y la página simplemente no muestra el historial.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const ARCHIVO = process.env.FDN_ALMACEN === "archivo" ? new URL("../data/historial-local.json", import.meta.url) : null;
export const hayAlmacen = Boolean((URL_ && TOKEN) || ARCHIVO);

const GUARDAR_DIAS = 400; // cada mes se borra solo al pasar este tiempo

// mes en hora de Lima: "2026-10"
const mesDe = (iso) => new Date(new Date(iso).getTime() - 5 * 36e5).toISOString().slice(0, 7);
const clave = (id, mes) => `cortes:${id}:${mes}`;
const idCorte = (c) => createHash("md5").update([c.empresa, c.inicio, c.lugar, (c.zonas || "").slice(0, 60)].join("|")).digest("hex").slice(0, 12);

async function redis(comandos) {
  const r = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(comandos),
  });
  if (!r.ok) throw new Error("almacén " + r.status);
  return (await r.json()).map((x) => x.result);
}

async function leerArchivo() {
  try { return JSON.parse(await readFile(ARCHIVO, "utf8")); } catch { return {}; }
}

// guarda (o actualiza) los cortes de una ciudad; cada corte lleva servicio y empresa
export async function guardar(id, cortes) {
  if (!hayAlmacen || !cortes.length) return;
  const porMes = {};
  for (const c of cortes) (porMes[mesDe(c.inicio)] ||= {})[idCorte(c)] = JSON.stringify({ ...c, visto: new Date().toISOString() });
  if (ARCHIVO) {
    const todo = await leerArchivo();
    for (const [mes, campos] of Object.entries(porMes)) Object.assign((todo[clave(id, mes)] ||= {}), campos);
    return writeFile(ARCHIVO, JSON.stringify(todo));
  }
  await redis(Object.entries(porMes).flatMap(([mes, campos]) => [
    ["HSET", clave(id, mes), ...Object.entries(campos).flat()],
    ["EXPIRE", clave(id, mes), String(GUARDAR_DIAS * 86400)],
  ]));
}

// cortes guardados de los últimos "dias" días
export async function leer(id, dias) {
  if (!hayAlmacen) return null;
  const meses = [...new Set([0, dias / 2, dias].map((d) => mesDe(new Date(Date.now() - d * 864e5).toISOString())))];
  let hashes;
  if (ARCHIVO) {
    const todo = await leerArchivo();
    hashes = meses.map((m) => todo[clave(id, m)] || {});
  } else {
    hashes = (await redis(meses.map((m) => ["HGETALL", clave(id, m)]))).map((arr) => {
      const o = {};
      for (let i = 0; i < (arr || []).length; i += 2) o[arr[i]] = arr[i + 1];
      return o;
    });
  }
  const desde = Date.now() - dias * 864e5;
  return hashes.flatMap((h) => Object.values(h).map((v) => JSON.parse(v))).filter((c) => new Date(c.inicio) >= desde);
}
