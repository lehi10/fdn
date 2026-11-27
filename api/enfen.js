// Últimos comunicados oficiales del ENFEN (Perú).
// Su RSS está desactualizado, así que leemos la portada, que sí lista los recientes.
import { getText, send, fail, decode, parseRss } from "./_util.js";

const HOME = "https://enfen.imarpe.gob.pe/";
const FEED = "https://enfen.imarpe.gob.pe/feed/";

export default async function handler(req, res) {
  try {
    const [html, xml] = await Promise.all([getText(HOME), getText(FEED).catch(() => "")]);

    const seen = new Set();
    const comunicados = [];
    for (const m of html.matchAll(/href="([^"]+\/download\/comunicado-oficial[^"]*)"[^>]*>([^<]+)</gi)) {
      const title = decode(m[2]);
      const num = title.match(/N[°º]\s*(\d+)\s*-\s*(\d{4})/i);
      const key = num ? `${num[2]}-${num[1].padStart(3, "0")}` : title;
      if (seen.has(key)) continue;
      seen.add(key);
      comunicados.push({ key, title, link: m[1].replace(/&amp;/g, "&").replace(/&refresh=[^&]*/, "") });
    }
    comunicados.sort((a, b) => b.key.localeCompare(a.key));

    // El estado de alerta solo aparece en los títulos del RSS ("Estado del sistema de alerta: ...")
    const conEstado = parseRss(xml).find((it) => /alerta:/i.test(it.title));
    const estado = conEstado
      ? { texto: conEstado.title.split(/alerta:\s*/i)[1].trim(), fuente: conEstado.title, link: conEstado.link, date: new Date(conEstado.date).toISOString() }
      : null;

    send(res, { estado, comunicados: comunicados.slice(0, 5).map(({ key, ...c }) => c) }, 3);
  } catch (err) {
    fail(res, err);
  }
}
