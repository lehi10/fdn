// Anomalías semanales de temperatura del mar (NOAA CPC), últimos dos años.
import { getText, send, fail } from "./_util.js";

const URL = "https://www.cpc.ncep.noaa.gov/data/indices/wksst9120.for";
const MESES = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };

export default async function handler(req, res) {
  try {
    const text = await getText(URL);
    const rows = [];
    for (const line of text.split("\n")) {
      const m = line.match(/^\s*(\d{2})([A-Z]{3})(\d{4})\s+(.+)$/);
      if (!m) continue;
      // los negativos vienen pegados al número anterior ("20.6-0.1")
      const nums = (m[4].match(/-?\d+\.\d/g) || []).map(Number);
      if (nums.length !== 8) continue;
      const d = `${m[3]}-${String(MESES[m[2]]).padStart(2, "0")}-${m[1]}`;
      // columnas: Niño1+2, Niño3, Niño3.4, Niño4 (temperatura, anomalía)
      rows.push({ d, n12: nums[1], n34: nums[5] });
    }
    send(res, rows.slice(-104), 6);
  } catch (err) {
    fail(res, err);
  }
}
