// Archivos con "_" en /api no son rutas en Vercel; esto es código compartido.

// algunos sitios (p. ej. TV Perú) rechazan agentes que no parecen navegador: ua = "navegador"
const NAVEGADOR = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
export async function getText(url, ua) {
  const r = await fetch(url, { headers: { "User-Agent": ua === "navegador" ? NAVEGADOR : "Mozilla/5.0 (fenomenodelnino)" } });
  if (!r.ok) throw new Error(`${url} respondió ${r.status}`);
  return r.text();
}

// horas: cuánto tiempo guarda Vercel la respuesta en su caché
export function send(res, data, horas) {
  res.setHeader("Cache-Control", `public, s-maxage=${horas * 3600}, stale-while-revalidate=86400`);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.status(200).send(JSON.stringify(data));
}

export function fail(res, err) {
  res.setHeader("Cache-Control", "public, s-maxage=300");
  res.status(502).json({ error: String(err.message || err) });
}

export function decode(s = "") {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
}

// Lector de RSS mínimo: suficiente para Google News y WordPress
export function parseRss(xml) {
  const tag = (block, name) => {
    const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
    return m ? decode(m[1]) : "";
  };
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, b]) => ({
    title: tag(b, "title"),
    link: tag(b, "link"),
    date: tag(b, "pubDate"),
    source: tag(b, "source"),
  }));
}
