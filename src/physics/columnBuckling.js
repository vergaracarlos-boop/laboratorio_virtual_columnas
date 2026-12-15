/**
 * Experimento B — Motor físico interno de estabilidad de columnas circulares macizas
 * (Beer & Johnston, Cap. 10: 10.1A, 10.1B y Parábola de Johnson).
 *
 * Excluye por completo carga excéntrica y fórmula de la secante.
 *
 * IMPORTANTE: `evaluateColumnTheory` es exclusivamente para el motor físico interno
 * y pruebas unitarias. La capa de interfaz/exportación solo consume `simulateColumnSensors`.
 */

const IMPERFECTION_EPSILON = 0.0015; // Tolerancia interna de rectitud de probeta (bifurcación realista)
const BUCKLING_NONLINEAR_BETA = 1.0;

/**
 * Resuelve la raíz positiva única de la forma normal de bifurcación imperfecta:
 *   β·u³ + (1 - ρ)·u - ε·ρ = 0,  para ρ >= 0.
 */
function solvePitchforkAmplitude(rho) {
  if (rho <= 0) {
    return 0;
  }

  // Estimación inicial garantizada por encima o cerca de la raíz única positiva
  let u =
    rho > 1
      ? Math.sqrt((rho - 1) / BUCKLING_NONLINEAR_BETA) + Math.cbrt(IMPERFECTION_EPSILON * rho)
      : Math.min((IMPERFECTION_EPSILON * rho) / Math.max(1 - rho, 0.02), Math.cbrt(IMPERFECTION_EPSILON * rho));

  u = Math.max(u, 1e-6);

  for (let i = 0; i < 20; i += 1) {
    const f = BUCKLING_NONLINEAR_BETA * u * u * u + (1 - rho) * u - IMPERFECTION_EPSILON * rho;
    const df = 3 * BUCKLING_NONLINEAR_BETA * u * u + (1 - rho);
    const nextU = u - f / df;
    if (nextU <= 0) {
      u = u * 0.5;
      continue;
    }
    if (Math.abs(nextU - u) < 1e-12) {
      return nextU;
    }
    u = nextU;
  }

  return u;
}

/**
 * Evaluación analítica interna exacta (SI).
 * No debe mostrarse directamente al estudiante en la interfaz.
 */
export function evaluateColumnTheory({ E_GPa, sigmaY_MPa, d_mm, L_m, K }) {
  if (E_GPa <= 0 || sigmaY_MPa <= 0 || d_mm <= 0 || L_m <= 0 || K <= 0) {
    throw new Error('Todos los parámetros físicos de la columna deben ser positivos');
  }

  const E_Pa = E_GPa * 1e9;
  const sigmaY_Pa = sigmaY_MPa * 1e6;
  const d_m = d_mm * 1e-3;

  const A_m2 = (Math.PI * d_m * d_m) / 4;
  const I_m4 = (Math.PI * Math.pow(d_m, 4)) / 64;
  const r_m = d_m / 4;
  const Le_m = K * L_m;
  const lambdaE = Le_m / r_m;

  const Cc = Math.sqrt((2 * Math.PI * Math.PI * E_Pa) / sigmaY_Pa);
  const sigmaEuler_Pa = (Math.PI * Math.PI * E_Pa) / (lambdaE * lambdaE);
  const sigmaJohnson_Pa = sigmaY_Pa * (1 - (sigmaY_Pa * lambdaE * lambdaE) / (4 * Math.PI * Math.PI * E_Pa));

  const regime = lambdaE >= Cc ? 'euler' : 'johnson';
  const sigmaCr_Pa = regime === 'euler' ? sigmaEuler_Pa : sigmaJohnson_Pa;
  const Pcr_N = sigmaCr_Pa * A_m2;
  const Pyield_N = sigmaY_Pa * A_m2;

  return {
    A_m2,
    I_m4,
    r_m,
    Le_m,
    lambdaE,
    Cc,
    regime,
    sigmaEuler_MPa: sigmaEuler_Pa / 1e6,
    sigmaJohnson_MPa: sigmaJohnson_Pa / 1e6,
    sigmaCr_MPa: sigmaCr_Pa / 1e6,
    Pcr_N,
    Pcr_kN: Pcr_N / 1000,
    Pyield_kN: Pyield_N / 1000,
  };
}

/**
 * Simula las lecturas crudas de los sensores de la prensa universal para un avance de prensa dado.
 * Cuando la probeta alcanza su capacidad límite interna (Euler o Parábola de Johnson),
 * la fuerza medida en la celda de carga (P_kN) se estabiliza en una meseta física
 * mientras continúan creciendo las deformaciones (δ lateral y/o ΔL axial).
 * Solo devuelve magnitudes físicas medibles y factores visuales; nunca expone Pcr, σcr, Cc ni λe.
 */
export function simulateColumnSensors(params, pressCommand_kN) {
  const safeCommand_kN = Math.max(0, pressCommand_kN);
  const theory = evaluateColumnTheory(params);

  const E_Pa = params.E_GPa * 1e9;
  const L_mm = params.L_m * 1000;

  const rho = theory.Pcr_kN > 0 ? safeCommand_kN / theory.Pcr_kN : 0;

  // Fuerza real leída por la celda de carga: lineal antes de falla, meseta física al pandear/ceder
  let measuredP_kN = safeCommand_kN;
  if (rho > 1) {
    const excess = rho - 1;
    measuredP_kN = theory.Pcr_kN * (1 + 0.015 * Math.tanh(2.5 * excess));
  }

  const P_N = measuredP_kN * 1000;

  // Acortamiento axial elástico lineal correspondiente a la carga soportada (mm)
  const deltaLElastic_mm = ((P_N * params.L_m) / (E_Pa * theory.A_m2)) * 1000;

  const slendernessRatio = theory.lambdaE / theory.Cc;

  // Transición continua entre columna muy corta (aplastamiento/cedencia axial) y pandeo lateral
  const lateralWeight = slendernessRatio >= 0.35 ? 1 : 0.06 + 0.94 * Math.pow(slendernessRatio / 0.35, 2);
  const yieldWeight = 1 - lateralWeight;

  // Deflexión lateral observable (mm)
  const u = solvePitchforkAmplitude(rho);
  const deltaRef_mm = 0.08 * L_mm; // 8% de la longitud de probeta como escala característica
  const deltaLateral_mm = Math.min(deltaRef_mm * u * lateralWeight, 0.22 * L_mm);

  // Acortamiento geométrico por curvatura de pandeo (mm)
  const deltaLBowing_mm = (Math.PI * Math.PI * deltaLateral_mm * deltaLateral_mm) / (4 * L_mm);

  // Fluencia plástica axial cuando la probeta es corta o intermedia (λe < Cc) y alcanza su límite
  let deltaLPlastic_mm = 0;
  let bulgeRatio = 0;
  if (slendernessRatio < 1 && rho > 0.94) {
    const inelasticity = 1 - slendernessRatio; // 0 en Cc, -> 1 en probeta muy corta
    const over = Math.max(0, rho - 0.94);
    const yieldStrain = params.sigmaY_MPa / (params.E_GPa * 1000);
    const deltaLYield_mm = yieldStrain * L_mm;
    deltaLPlastic_mm = deltaLYield_mm * inelasticity * (2.5 * over + 28 * over * over);
    bulgeRatio = Math.min(0.14, yieldWeight * (0.45 * over + 1.8 * over * over));
  }

  const axialShortening_mm = deltaLElastic_mm + deltaLBowing_mm + deltaLPlastic_mm;

  // Amplitud normalizada [0, 1] para visualización en canvas (sin saturar la geometría)
  const visualDeflectionRatio = Math.min(1, deltaLateral_mm / (0.065 * L_mm));

  return {
    P_kN: measuredP_kN,
    deltaLateral_mm,
    axialShortening_mm,
    visualDeflectionRatio,
    bulgeRatio,
  };
}
