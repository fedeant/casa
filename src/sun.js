// Posición del sol (algoritmo NOAA) para la ubicación de la casa.
export const LAT = -34.8744, LON = -56.0294, TZ = -3, AZ_U = 310;
const R = Math.PI / 180;
export const dayOfYear = d => Math.round((Date.UTC(d.y, d.m - 1, d.d) - Date.UTC(d.y, 0, 0)) / 864e5);
function core(d, h) { // d: {y,m,d}, h: hora local decimal
  const jd = Date.UTC(d.y, d.m - 1, d.d) / 864e5 + 2440587.5 + (h - TZ) / 24, T = (jd - 2451545) / 36525;
  const L = (280.46646 + T * (36000.76983 + T * .0003032)) % 360, M = 357.52911 + T * (35999.05029 - .0001537 * T), e = .016708634 - T * .000042037;
  const C = Math.sin(M * R) * (1.914602 - T * .004817) + Math.sin(2 * M * R) * (.019993 - .000101 * T) + Math.sin(3 * M * R) * .000289, om = 125.04 - 1934.136 * T;
  const lam = L + C - .00569 - .00478 * Math.sin(om * R), eps = 23.439291 - .0130042 * T + .00256 * Math.cos(om * R), dec = Math.asin(Math.sin(eps * R) * Math.sin(lam * R));
  const y = Math.tan(eps / 2 * R) ** 2, eq = 4 / R * (y * Math.sin(2 * L * R) - 2 * e * Math.sin(M * R) + 4 * e * y * Math.sin(M * R) * Math.cos(2 * L * R) - .5 * y * y * Math.sin(4 * L * R) - 1.25 * e * e * Math.sin(2 * M * R));
  return { dec, eq };
}
export function sunPos(d, h) {
  const { dec, eq } = core(d, h), tst = h * 60 + eq + 4 * LON - 60 * TZ, ha = (tst / 4 - 180) * R, la = LAT * R;
  const s = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha), alt = Math.asin(s);
  let az = Math.atan2(-Math.sin(ha) * Math.cos(dec), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.sin(la) * Math.cos(ha)); if (az < 0) az += 2 * Math.PI;
  const D = alt / R, rf = D > 85 ? 0 : D > -.575 ? (1.02 / Math.tan((D + 10.3 / (D + 5.11)) * R)) / 60 : 0; return { az, alt: alt + rf * R };
}
export function sunTimes(d) {
  const { dec, eq } = core(d, 12), la = LAT * R, c = (Math.cos(90.833 * R) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec)), H = Math.acos(Math.max(-1, Math.min(1, c))) / R, noon = (720 - 4 * LON - eq + 60 * TZ) / 60;
  return { rise: noon - H / 15, noon, set: noon + H / 15 };
}
export function sunDir(p, out) { const a = p.az - AZ_U * R, c = Math.cos(p.alt); return out.set(c * Math.cos(a), Math.sin(p.alt), c * Math.sin(a)); }
