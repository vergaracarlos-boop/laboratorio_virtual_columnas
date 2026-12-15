/**
 * Formas modales normalizadas de pandeo w(ξ) para ξ = y / L ∈ [0, 1]
 * correspondientes a las 4 configuraciones de apoyo (Beer Cap. 10: 10.1A y 10.1B).
 * Todas cumplen max_{ξ ∈ [0,1]} |w(ξ)| = 1.
 */

// Primera raíz positiva exacta de tan(α) = α (para extremo empotrado–articulado)
export const FIXED_PINNED_ALPHA = 4.493409457909064;
export const FIXED_PINNED_XI_MAX = (2 * Math.atan(FIXED_PINNED_ALPHA)) / FIXED_PINNED_ALPHA;
const FIXED_PINNED_RAW_MAX = FIXED_PINNED_ALPHA * (2 - FIXED_PINNED_XI_MAX);

export function evaluateBucklingShape(supportId, xi) {
  const x = Math.max(0, Math.min(1, xi));

  switch (supportId) {
    case 'pinned-pinned':
      return Math.sin(Math.PI * x);

    case 'fixed-free':
      return 1 - Math.cos((Math.PI * x) / 2);

    case 'fixed-fixed':
      return 0.5 * (1 - Math.cos(2 * Math.PI * x));

    case 'fixed-pinned': {
      const a = FIXED_PINNED_ALPHA;
      const raw = Math.sin(a * x) - a * Math.cos(a * x) + a * (1 - x);
      return raw / FIXED_PINNED_RAW_MAX;
    }

    default:
      throw new Error(`Forma modal desconocida para apoyo: ${supportId}`);
  }
}

/**
 * Posición normalizada ξ ∈ [0, 1] donde se ubica el sensor LVDT lateral
 * (punto de máxima deflexión de la forma modal).
 */
export function getSensorPositionXi(supportId) {
  switch (supportId) {
    case 'pinned-pinned':
      return 0.5;
    case 'fixed-free':
      return 1.0;
    case 'fixed-fixed':
      return 0.5;
    case 'fixed-pinned':
      return FIXED_PINNED_XI_MAX;
    default:
      throw new Error(`Posición de sensor desconocida para apoyo: ${supportId}`);
  }
}
