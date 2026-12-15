/**
 * Rangos discretos estándar de celda de carga (serie 1–2–5).
 * Permite seleccionar escalas realistas de laboratorio sin revelar Pcr por el tope del control.
 */
export const EXP_A_SCALES_N = Object.freeze([200, 500, 1000, 2000, 5000, 10000, 20000]);

export const EXP_B_SCALES_KN = Object.freeze([
  0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 250, 500, 1000, 2000,
]);

/**
 * Devuelve el primer peldaño estándar de celda de carga con holgura suficiente
 * para observar el fenómeno sin acoplar proporcionalmente el tope al umbral crítico.
 */
export function selectLoadScale(referenceLoad, scales, marginFactor = 1.35) {
  if (!Array.isArray(scales) || scales.length === 0) {
    throw new Error('La lista de escalas de carga no puede estar vacía');
  }
  const target = Math.max(0, referenceLoad) * marginFactor;
  for (const scale of scales) {
    if (scale >= target) {
      return scale;
    }
  }
  return scales[scales.length - 1];
}

export function formatScaleLabel(value, unit) {
  if (unit === 'N' && value >= 1000) {
    const kN = value / 1000;
    return `${Number.isInteger(kN) ? kN : kN.toFixed(1)} kN (${value} N)`;
  }
  if (unit === 'kN' && value < 1) {
    return `${value.toFixed(1)} kN`;
  }
  return `${value} ${unit}`;
}
