// Niño 1+2 mes a mes en los grandes Niños, para comparar con el actual.
// Histórico: NOAA ERSSTv5 mensual (base 1991-2020).
// Meses recientes que ERSST aún no publica: promedio mensual de los datos semanales OISST (misma base).
import { getText, send, fail } from "./_util.js";

const MENSUAL = "https://www.cpc.ncep.noaa.gov/data/indices/ersst5.nino.mth.91-20.ascii";
const SEMANAL = "https://www.cpc.ncep.noaa.gov/data/indices/wksst9120.for";
const MESES = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };

// Año de inicio de cada evento: la serie va de enero de ese año a junio del siguiente (18 meses)
const EVENTOS = [
  { id: "1982", nombre: "1982–83", inicio: 1982 },
  { id: "1997", nombre: "1997–98", inicio: 1997 },
  { id: "2017", nombre: "2017 (Niño Costero)", inicio: 2017 },
  { id: "2023", nombre: "2023–24", inicio: 2023 },
];

export default async function handler(req, res) {
  try {
    const [mensual, semanal] = await Promise.all([getText(MENSUAL), getText(SEMANAL)]);

    const anom = {}; // "AAAA-MM" -> anomalía Niño 1+2
    for (const line of mensual.split("\n")) {
      const p = line.trim().split(/\s+/);
      if (p.length < 10 || !/^\d{4}$/.test(p[0])) continue;
      anom[`${p[0]}-${p[1].padStart(2, "0")}`] = +p[3];
    }

    // completar con promedios semanales los meses que faltan
    const sem = {};
    for (const line of semanal.split("\n")) {
      const m = line.match(/^\s*\d{2}([A-Z]{3})(\d{4})\s+(.+)$/);
      if (!m) continue;
      const nums = (m[3].match(/-?\d+\.\d/g) || []).map(Number);
      if (nums.length !== 8) continue;
      const k = `${m[2]}-${String(MESES[m[1]]).padStart(2, "0")}`;
      (sem[k] ||= []).push(nums[1]);
    }
    const estimados = [];
    for (const [k, v] of Object.entries(sem)) {
      if (anom[k] === undefined) {
        anom[k] = +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2);
        estimados.push(k);
      }
    }

    const serie = (inicio) =>
      Array.from({ length: 18 }, (_, i) => {
        const y = inicio + Math.floor(i / 12), mm = (i % 12) + 1;
        const v = anom[`${y}-${String(mm).padStart(2, "0")}`];
        return v === undefined ? null : v;
      });

    const ultimo = Object.keys(anom).sort().pop();
    const inicioActual = +ultimo.slice(0, 4) - (+ultimo.slice(5) <= 6 && anom[`${+ultimo.slice(0, 4) - 1}-12`] > 1 ? 1 : 0);

    send(res, {
      eventos: EVENTOS.map((e) => ({ ...e, valores: serie(e.inicio) })),
      actual: { id: "actual", nombre: `${inicioActual}–${String(inicioActual + 1).slice(2)} (actual)`, inicio: inicioActual, valores: serie(inicioActual) },
      ultimo,
      estimados: estimados.sort(),
    }, 12);
  } catch (err) {
    fail(res, err);
  }
}
