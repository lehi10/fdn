// Todo lo de una ciudad: cortes de agua y luz, comunicados oficiales y noticias.
// La lista de ciudades y sus fuentes está en _regiones.json.
// Uso: /api/region?c=arequipa
import REGIONES from "./_regiones.json" with { type: "json" };
import { getText, send, fail, decode, parseRss } from "./_util.js";
import { guardar, leer } from "./_almacen.js";

// instituciones nacionales: solo tomamos sus notas que nombran a la ciudad
const NACIONALES = ["indeci", "senamhi", "osinergmin", "sunass", "minsa"];
const CON_LISTA = ["gobpe-incidencias", "seal", "pluz"];
// notas de una empresa que tratan del servicio (no de licitaciones, charlas, etc.)
const SERVICIO = /corte|suspen|interrup|restablec|reposici|sin (agua|luz|servicio|energ)|desabastec|abastec|cisterna|aver[ií]a|rotura|fuga|emergencia|lluvia|huaico|FEN\b|Ni[ñn]o/i;
// trámites y compras que no interesan aquí aunque digan "suspensión" o "servicio"
const RUIDO = /mesa de partes|licitaci|convocatoria|postores|venta directa|adjudicaci|proceso de selecci|concurso p[uú]blico|prácticas|becas/i;
// notas del gobierno regional o la municipalidad que importan aquí: clima, riesgos, salud y servicios
const LOCAL = new RegExp(SERVICIO.source + "|prevenc|prevenir|riesgo|dengue|salud|alerta|quebrada|drenaje|bombeo|inundac|desborde|sismo|simulacro|calor|helada|friaje|limpieza|evacua|damnific", "i");

export default async function handler(req, res) {
  const id = new URL(req.url, "http://x").searchParams.get("c");
  const R = REGIONES[id];
  if (!R || id.startsWith("_")) {
    res.statusCode = 404;
    return res.end("ciudad desconocida");
  }
  try {
    const palabras = new RegExp(R.palabras, "i");
    const [servicios, oficiales, noticias] = await Promise.all([
      leerServicios(R),
      Promise.all([
        ...R.oficiales.map((inst) => gobpe(inst).then((xs) => xs.filter((x) => LOCAL.test(x.titulo + " " + x.resumen) && !RUIDO.test(x.titulo))).catch(() => [])),
        ...NACIONALES.map((inst) => gobpe(inst).then((xs) => xs.filter((x) => palabras.test(x.titulo + " " + x.resumen))).catch(() => [])),
      ]).then((ls) => ls.flat().sort((a, b) => b.fecha.localeCompare(a.fecha)).filter((x) => Date.now() - new Date(x.fecha) < 30 * 864e5).slice(0, 12)),
      medios(R, palabras).catch(() => []),
    ]);
    // historial: guardamos lo que vimos y contamos los cortes de los últimos 30 días
    let historial = null;
    try {
      await guardar(id, paraGuardar(servicios));
      historial = resumirHistorial(await leer(id, DIAS_HISTORIAL), servicios);
    } catch (err) {
      console.error("historial", err.message);
    }
    send(res, { id, nombre: R.nombre, servicios, historial, oficiales, noticias, actualizado: new Date().toISOString() }, 0.5);
  } catch (err) {
    fail(res, err);
  }
}

// lee las fuentes de agua y luz de una ciudad (también lo usa /api/registrar)
export function leerServicios(R) {
  return Promise.all(R.servicios.map(async (s) => {
    const leidos = await Promise.all(s.fuentes.map((f) => LECTORES[f.tipo](f).then((r) => ({ ...r, ok: true }), () => ({ cortes: [], avisos: [], ok: false }))));
    const todos = leidos.flatMap((l) => l.cortes);
    return {
      servicio: s.servicio, empresa: s.empresa, cubre: s.cubre,
      // true si la empresa publica sus cortes uno por uno (si no, solo hay avisos)
      lista: s.fuentes.some((f) => CON_LISTA.includes(f.tipo)),
      // por venir o en curso (y los que terminaron hace menos de 2 horas)
      cortes: todos.filter((c) => !terminado(c)).sort((a, b) => a.inicio.localeCompare(b.inicio)),
      // los últimos que ya terminaron, para ver el historial
      recientes: todos.filter(terminado).sort((a, b) => b.inicio.localeCompare(a.inicio)).slice(0, 5),
      todos,
      avisos: leidos.flatMap((l) => l.avisos).filter((a) => SERVICIO.test(a.titulo + " " + a.resumen) && !RUIDO.test(a.titulo)).slice(0, 6),
      fallo: leidos.some((l) => !l.ok),
    };
  // "todos" (incluye los de días pasados) sirve para el historial pero no viaja al navegador: no enumerable
  })).then((ss) => ss.map(({ todos, ...s }) => Object.defineProperty(s, "todos", { value: todos, enumerable: false })));
}

// cortes para el historial, con su servicio y empresa
export const paraGuardar = (servicios) => servicios.flatMap((s) => s.todos.map((c) => ({ ...c, servicio: s.servicio, empresa: s.empresa })));

/* ===== Historial de los últimos 30 días ===== */
const DIAS_HISTORIAL = 30;
function resumirHistorial(guardados, servicios) {
  if (!guardados) return null;
  const ahora = Date.now();
  const empezados = guardados.filter((c) => new Date(c.inicio) <= ahora);
  if (!empezados.length) return null;
  const out = { dias: DIAS_HISTORIAL, desde: empezados.reduce((m, c) => (c.inicio < m ? c.inicio : m), empezados[0].inicio) };
  for (const tipo of ["agua", "luz"]) {
    if (!servicios.some((s) => s.servicio === tipo && s.lista)) continue;
    const cs = empezados.filter((c) => c.servicio === tipo);
    const porLugar = {};
    cs.forEach((c) => { if (c.lugar) porLugar[c.lugar] = (porLugar[c.lugar] || 0) + 1; });
    const horas = cs.map((c) => (new Date(c.fin) - new Date(c.inicio)) / 36e5).filter((h) => h > 0).sort((a, b) => a - b);
    // cortes por semana, de la más antigua a la actual (semanas de 7 días que terminan hoy)
    const semanas = Array.from({ length: 4 }, (_, i) => {
      const fin = ahora - (3 - i) * 7 * 864e5, ini = fin - 7 * 864e5;
      return { desde: new Date(ini).toISOString(), n: cs.filter((c) => { const t = new Date(c.inicio); return t > ini && t <= fin; }).length };
    });
    out[tipo] = {
      total: cs.length,
      imprevistos: cs.filter((c) => !c.programado).length,
      horasTipicas: horas.length ? Math.round(horas[Math.floor(horas.length / 2)] * 10) / 10 : null,
      lugares: Object.entries(porLugar).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([lugar, n]) => ({ lugar, n })),
      semanas,
    };
  }
  return out;
}

/* ===== Fechas en hora de Lima (UTC−5, sin horario de verano) ===== */
const MESES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
const hora = (y, m, d, hh = 0, mm = 0) => new Date(Date.UTC(+y, +m - 1, +d, +hh + 5, +mm)).toISOString();
// "22 de octubre de 2026" → ISO
const fechaTexto = (s) => { const m = s.match(/(\d{1,2}) de (\w+) de (\d{4})/); return m && MESES[m[2].toLowerCase()] ? hora(m[3], MESES[m[2].toLowerCase()], m[1], 12) : null; };
// corte que empieza en "inicio" y termina a las hh:mm; si la hora es menor, termina al día siguiente
function rango(y, m, d, h1, h2) {
  const ini = hora(y, m, d, ...h1.split(":")); let fin = hora(y, m, d, ...h2.split(":"));
  if (fin <= ini) fin = new Date(new Date(fin).getTime() + 864e5).toISOString();
  return [ini, fin];
}
const limpio = (s) => decode(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
// los lectores devuelven cortes de hasta 7 días atrás; luego se separan en vigentes y recientes
const vigente = (c) => new Date(c.fin) > Date.now() - 7 * 864e5;
const terminado = (c) => new Date(c.fin) < Date.now() - 2 * 36e5;

/* ===== gob.pe: notas de cada institución (gob.pe/institucion/<id>/noticias.json) ===== */
async function gobpe(inst) {
  const xs = JSON.parse(await getText(`https://www.gob.pe/institucion/${inst}/noticias.json`));
  return xs.map((x) => ({ titulo: limpio(x.title), resumen: limpio(x.description).slice(0, 220), fecha: fechaTexto(x.date), link: x.url, fuente: inst }))
    .filter((x) => x.fecha);
}
// texto de una nota de gob.pe
async function notaGobpe(url) {
  const html = await getText(url);
  const m = html.match(/<article[\s\S]*?<\/article>/) || html.match(/<main[\s\S]*?<\/main>/);
  return limpio(m ? m[0] : html);
}

export const LECTORES = {
  // notas de prensa que hablan del servicio
  "gobpe-avisos": async (f) => ({ cortes: [], avisos: await gobpe(f.inst) }),

  // SEDAPAR publica cada corte como "Incidencia N-AAAA" con campos fijos
  "gobpe-incidencias": async (f) => {
    const notas = (await gobpe(f.inst)).filter((x) => /^Incidencia/i.test(x.titulo));
    const cortes = await Promise.all(notas.map(async (n) => {
      const t = await notaGobpe(n.link).catch(() => "");
      const campo = (re) => { const m = t.match(re); return m ? m[1].trim() : ""; };
      const fh = (re) => { const m = t.match(re); return m ? hora(m[3], m[2], m[1], m[4], m[5]) : null; };
      const inicio = fh(/(?:cierre|inicio|corte)[^:]*:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*[–-]?\s*(\d{1,2}):(\d{2})/i) || n.fecha;
      let fin = fh(/(?:reposici[oó]n|restablec\w*)[^:]*:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*[–-]?\s*(\d{1,2}):(\d{2})/i);
      if (!fin || fin < inicio) fin = new Date(new Date(inicio).getTime() + 12 * 36e5).toISOString();
      return {
        titulo: n.resumen || n.titulo, codigo: n.titulo, programado: !/imprevist|emergencia/i.test(n.resumen + t.slice(0, 300)),
        motivo: campo(/Motivo:\s*(.+?)\s+(?=Fecha|Distrito|Hora)/i),
        lugar: campo(/Distrito\(?s?\)?:\s*(.+?)\s+(?=Circuito|Zona|Sector|Fecha|$)/i),
        zonas: campo(/Zonas? afectadas?:\s*(.+?)(?:\s+Esta noticia|\s+Compartir|$)/i).slice(0, 600),
        inicio, fin, link: n.link,
      };
    }));
    return { cortes: cortes.filter(vigente), avisos: [] };
  },

  // SEAL: calendario de SharePoint con descripción por campos ("Hora : 08:00 a 15:00 Hrs.")
  seal: async () => {
    const base = "https://www.seal.com.pe/clientes/_api/web/lists/getbytitle('Calendario')/items?$top=60&$orderby=ID%20desc&$select=Id,Title,Location,EventDate,EndDate,Description";
    const r = await fetch(base, { headers: { Accept: "application/json;odata=nometadata", "User-Agent": "Mozilla/5.0 (fenomenodelnino)" } });
    if (!r.ok) throw new Error("SEAL " + r.status);
    const cortes = (await r.json()).value.map((it) => {
      const d = decode(it.Description || "").replace(/&#58;/g, ":").replace(/<[^>]+>/g, "\n").replace(/\t/g, " ");
      const campo = (re) => { const m = d.match(re); return m ? m[1].replace(/\s+/g, " ").trim().replace(/\.$/, "") : ""; };
      const zonas = campo(/Zonas?(?: afectadas)?\s*:\s*([\s\S]+?)(?:\r?\n\s*(?:Subestaci|Suministro|Nota|Recomend)|$)/i);
      const dist = zonas.match(/distritos? (?:de |del )?([^:]+):/i);
      return {
        titulo: decode(it.Title).replace(/\.\s*$/, "").toLowerCase().replace(/^./, (c) => c.toUpperCase()),
        programado: true,
        motivo: campo(/Motivo\s*:\s*(.+)/i),
        lugar: dist ? dist[1].trim().replace(/^de /i, "") : "",
        circuito: campo(/Circuito\s*:\s*(.+)/i),
        zonas: zonas.replace(/^Urbanizaciones (?:del? )?distritos? (?:de |del )?[^:]+:\s*/i, "").slice(0, 600),
        inicio: new Date(it.EventDate).toISOString(), fin: new Date(it.EndDate).toISOString(),
        link: "https://www.seal.com.pe/clientes/Lists/Calendario/DispForm.aspx?ID=" + it.Id,
      };
    });
    return { cortes: cortes.filter(vigente), avisos: [] };
  },

  // Pluz: un PDF por semana con día, distrito, horario y calles
  pluz: async () => {
    const pagina = "https://www.pluz.pe/es/ayuda/enterate-de-los-cortes-de-luz-programados.html";
    const pdfs = [...(await getText(pagina)).matchAll(/href="([^"]*Cortes[^"]*programados[^"]*\.pdf)"/gi)].map((m) => new URL(decode(m[1]), pagina).href).slice(0, 2);
    const { getDocumentProxy } = await import("unpdf");
    const listas = await Promise.all(pdfs.map(async (u) => {
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (fenomenodelnino)" } });
      if (!r.ok) return [];
      return leerPluz(await getDocumentProxy(new Uint8Array(await r.arrayBuffer())), u);
    }));
    const vistos = new Set();
    const cortes = listas.flat().filter((c) => { const k = c.inicio + c.lugar + c.zonas.slice(0, 40); return !vistos.has(k) && vistos.add(k); });
    return { cortes: cortes.filter(vigente), avisos: [] };
  },
};

const DIA = /^(LUNES|MARTES|MI[EÉ]RCOLES|JUEVES|VIERNES|S[AÁ]BADO|DOMINGO)\s+(\d{1,2})-(\d{1,2})-(\d{4})$/i;
const HORARIO = /(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})\s*$/;
async function leerPluz(pdf, link) {
  const cortes = []; let dia = null, actual = null;
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const filas = {};
    for (const it of (await page.getTextContent()).items) {
      if (!it.str || !it.str.trim()) continue;
      const y = Math.round(it.transform[5] / 2) * 2;
      (filas[y] ||= []).push([it.transform[4], it.str]);
    }
    for (const y of Object.keys(filas).sort((a, b) => b - a)) {
      const linea = filas[y].sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(" ").replace(/\s+/g, " ").trim();
      let m;
      if ((m = linea.match(DIA))) { dia = m.slice(2); actual = null; continue; }
      if (!dia || /^SEMANA DEL/i.test(linea)) continue;
      if ((m = linea.match(HORARIO))) {
        const [inicio, fin] = rango(dia[2], dia[1], dia[0], m[1], m[2]);
        actual = { titulo: "Corte programado", programado: true, motivo: "", lugar: titulo(linea.replace(HORARIO, "").trim()), zonas: "", inicio, fin, link };
        cortes.push(actual);
      } else if (actual) {
        actual.zonas = (actual.zonas + " " + linea).trim().slice(0, 600);
      }
    }
  }
  return cortes;
}
const titulo = (s) => s.toLowerCase().replace(/(^|\s|\()([a-záéíóúñ])/g, (_, a, b) => a + b.toUpperCase()).replace(/\b(De|Del|La|Las|Los|Y)\b/g, (w) => w.toLowerCase()).replace(/^./, (c) => c.toUpperCase());

/* ===== Noticias de medios sobre la ciudad (Google Noticias) ===== */
async function medios(R, palabras) {
  const q = `${R.noticias} (lluvia OR lluvias OR huaico OR "corte de agua" OR "corte de luz" OR "El Niño" OR inundación OR desborde OR emergencia) when:7d`;
  const xs = parseRss(await getText("https://news.google.com/rss/search?hl=es-419&gl=PE&ceid=PE:es-419&q=" + encodeURIComponent(q)));
  const vistos = new Set();
  return xs.map((it) => ({ titulo: it.source ? it.title.replace(/\s+-\s+[^-]+$/, "") : it.title, link: it.link, fuente: it.source, fecha: new Date(it.date).toISOString() }))
    .filter((it) => palabras.test(it.titulo))
    .filter((it) => { const k = it.titulo.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 50); return !vistos.has(k) && vistos.add(k); })
    .sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 10);
}
