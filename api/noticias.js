// Noticias recientes sobre El Niño en el Perú, con foto y un resumen corto del propio medio.
// Leemos directo los RSS de medios peruanos (traen imagen) y completamos con Google Noticias (no trae).
// Uso: /api/noticias (portada: 12 de la última semana)  ·  /api/noticias?n=40&dias=30 (página de noticias)
import { getText, send, fail, decode, parseRss } from "./_util.js";

// tipo: "grande" (medios nacionales), "independiente", "regional" o "estatal"
// peru: true → el medio cubre toda la región; solo tomamos notas que mencionan al Perú
const MEDIOS = [
  { nombre: "Andina", tipo: "estatal", url: "https://andina.pe/agencia/rss.aspx" },
  { nombre: "TV Perú", tipo: "estatal", url: "https://www.tvperu.gob.pe/rss.xml", ua: "navegador" },
  { nombre: "Radio Nacional", tipo: "estatal", url: "https://www.radionacional.gob.pe/rss.xml", ua: "navegador" },
  { nombre: "RPP", tipo: "grande", url: "https://rpp.pe/rss" },
  { nombre: "El Comercio", tipo: "grande", url: "https://elcomercio.pe/arcio/rss/" },
  { nombre: "Gestión", tipo: "grande", url: "https://gestion.pe/arcio/rss/" },
  { nombre: "La República", tipo: "grande", url: "https://larepublica.pe/rss/sociedad.xml", ua: "navegador" },
  { nombre: "Correo", tipo: "grande", url: "https://diariocorreo.pe/arcio/rss/" },
  { nombre: "Canal N", tipo: "grande", url: "https://canaln.pe/feed" },
  { nombre: "Infobae", tipo: "grande", url: "https://www.infobae.com/arc/outboundfeeds/rss/category/peru/" },
  { nombre: "Inforegión", tipo: "regional", url: "https://www.inforegion.pe/feed/" },
  { nombre: "El Búho", tipo: "regional", url: "https://elbuho.pe/feed/" },
  { nombre: "Mongabay Latam", tipo: "independiente", url: "https://es.mongabay.com/feed/", peru: true },
  { nombre: "Actualidad Ambiental", tipo: "independiente", url: "https://www.actualidadambiental.pe/feed/" },
  { nombre: "Salud con Lupa", tipo: "independiente", url: "https://saludconlupa.com/feed/" },
  { nombre: "IDL-Reporteros", tipo: "independiente", url: "https://www.idl-reporteros.pe/feed/" },
  { nombre: "Wayka", tipo: "independiente", url: "https://wayka.pe/feed/" },
  { nombre: "Sudaca", tipo: "independiente", url: "https://sudaca.pe/feed/" },
];
const TIPO = Object.fromEntries(MEDIOS.map((m) => [m.nombre, m.tipo]));
const PERU = /Per[uú]|peruan/i;
const google = (dias) => "https://news.google.com/rss/search?hl=es-419&gl=PE&ceid=PE:es-419&q=" +
  encodeURIComponent(`"fenómeno El Niño" OR "Niño Costero" Perú when:${dias}d`);

// "El Niño" con mayúscula; así no entran notas sobre niños
const TEMA = /Fen[oó]meno (?:de )?(?:El|del) Ni[ñn]o|Ni[ñn]o Costero|El Ni[ñn]o\b/;

export default async function handler(req, res) {
  try {
    const q = new URL(req.url, "http://x").searchParams;
    const n = Math.min(60, Math.max(1, +q.get("n") || 12));
    const dias = Math.min(30, Math.max(1, +q.get("dias") || 7));
    const feeds = await Promise.all(MEDIOS.map((m) =>
      getText(m.url, m.ua).then((x) => leer(x, m.nombre).filter((it) => !m.peru || PERU.test(it.title + " " + it.resumen))).catch(() => [])));
    let items = feeds.flat().filter((it) => TEMA.test(it.title + " " + it.resumen) && Date.now() - new Date(it.date) < dias * 864e5);

    const gn = await getText(google(dias)).then(parseRss).catch(() => []);
    items = items.concat(gn.map((it) => ({
      title: it.source ? it.title.replace(/\s+-\s+[^-]+$/, "") : it.title,
      link: it.link, source: (it.source || "").replace(/^Agencia /, ""), date: it.date, image: null, resumen: "",
    })));

    // sin duplicados: misma noticia en dos fuentes
    const seen = new Set();
    items = items
      .map((it) => ({ ...it, date: new Date(it.date).toISOString() }))
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((it) => {
        const k = it.title.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").slice(0, 60);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });

    // primero las que hablan de El Niño en el título y tienen foto; luego el resto, cada grupo por fecha
    const peso = (i) => (TEMA.test(i.title) ? 0 : 2) + (i.image ? 0 : 1);
    items.sort((a, b) => peso(a) - peso(b) || b.date.localeCompare(a.date));
    // variedad: ningún medio ocupa más de un sexto de la lista (mínimo 3)
    const tope = Math.max(3, Math.ceil(n / 6)), porMedio = {};
    items = items.filter((it) => (porMedio[it.source] = (porMedio[it.source] || 0) + 1) <= tope);
    send(res, items.slice(0, n).map(({ resumen, ...it }) => ({ ...it, tipo: TIPO[it.source] || "grande", resumen: corto(resumen, it.title) })), 1);
  } catch (err) {
    fail(res, err);
  }
}

// Resumen de unas dos líneas, cortado en una palabra; vacío si solo repite el titular
function corto(t, titulo) {
  t = decode(t || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
    .replace(/(La entrada|The post) .*$/, "").trim();
  if (!t || t.toLowerCase().startsWith(titulo.toLowerCase().slice(0, 40))) return "";
  return t.length <= 230 ? t : t.slice(0, 230).replace(/\s+\S*$/, "") + "…";
}

// Lee RSS 2.0 y Atom, y busca la imagen donde cada medio la pone
function leer(xml, fuente) {
  const bloques = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/g) || [];
  return bloques.map((b) => {
    const tag = (n) => { const m = b.match(new RegExp(`<${n}\\b[^>]*>([\\s\\S]*?)</${n}>`)); return m ? decode(m[1]) : ""; };
    const attr = (re) => { const m = b.match(re); return m ? decode(m[1]).replace(/&amp;/g, "&") : null; };
    const link = tag("link") || attr(/<link[^>]+href="([^"]+)"/);
    const resumen = (tag("description") || tag("summary") || tag("content")).replace(/<[^>]+>/g, " ");
    const image =
      attr(/<media:content[^>]+url="([^"]+)"[^>]*(?:medium="image"|type="image)/) ||
      attr(/<media:content[^>]+url="([^"]+\.(?:jpe?g|png|webp)[^"]*)"/i) ||
      attr(/<media:thumbnail[^>]+url="([^"]+)"/) ||
      attr(/<enclosure[^>]+url="([^"]+)"[^>]*type="image/) ||
      attr(/<img[^>]+src="([^"]+)"/);
    return {
      title: tag("title").replace(/<[^>]+>/g, ""),
      link: link.trim(),
      date: tag("pubDate") || tag("updated") || tag("published"),
      source: fuente,
      image: image && /^https:\/\//.test(image) ? image : null,
      resumen: resumen.slice(0, 400),
    };
  }).filter((it) => it.title && it.link && it.date);
}
