/**
 * Experimento B — Motor físico interno de estabilidad de columnas circulares macizas
 * (Beer & Johnston, Cap. 10: 10.1A, 10.1B, Parábola de Johnson) e imperfecciones
 * físicas en segundo plano (curvatura inicial δ0, variación en σY, amplificación
 * δ = δ0 / (1 - P/Pe) y carga máxima de primera fluencia de Ayrton-Perry).
 *
 * Excluye por completo carga excéntrica, fórmula de la secante y métodos ASD/LRFD.
 *
 * IMPORTANTE:
 * - `evaluateColumnTheory` conserva la curva teórica de referencia (Euler + Parábola de Johnson).
 * - Las imperfecciones de probeta y la semilla (`seedId`) permanecen ocultas en segundo plano.
 * - El ruido de medición se aplica únicamente sobre las lecturas de los sensores mediante
 *   `applySensorReadoutNoise`, sin modificar las propiedades físicas de la probeta.
 */

const DELTA0_MEAN_DIVISOR = 1750; // Media asumida en el rango L/1500–L/2000 (docs/estudio_imperfeccion_ensayo.md)
const DELTA0_MAX_DIVISOR = 1000; // Tolerancia máxima de fabricación L/1000 (truncamiento por rechazo)
const DELTA0_CV = 0.35; // Coeficiente de variación lognormal de δ0
const SIGMAY_CV = 0.05; // Variación lognormal ligera en σY (centrada en nominal)
export const SHORT_COLUMN_SLENDERNESS_LIMIT = 20; // λe <= 20: falla por resistencia (cedencia)

/**
 * Clasifica el régimen de falla según la esbeltez efectiva λe y la esbeltez crítica λc (Cc):
 * - λe <= 20: Falla por resistencia (cedencia)
 * - 20 < λe <= λc: Pandeo inelástico (Johnson)
 * - λe > λc: Pandeo elástico (Euler)
 */
export function classifyFailureRegime(lambdaE, lambdaC) {
  if (lambdaE <= SHORT_COLUMN_SLENDERNESS_LIMIT) {
    return Object.freeze({
      code: 'yielding',
      label: 'Falla por resistencia (cedencia)',
      detail: 'El material alcanza σY antes de perder estabilidad por esbeltez.',
    });
  }
  if (lambdaE <= lambdaC) {
    return Object.freeze({
      code: 'inelastic',
      label: 'Pandeo inelástico (Johnson)',
      detail: 'Pandeo inelástico en la zona de transición de la Parábola de Johnson.',
    });
  }
  return Object.freeze({
    code: 'elastic',
    label: 'Pandeo elástico (Euler)',
    detail: 'Pérdida de estabilidad elástica gobernada por la rigidez flexional (Euler).',
  });
}

/**
 * Hash determinista FNV-1a (32 bits sin signo) para convertir un seedId ("PRB-48291")
 * en una semilla entera para Mulberry32.
 */
export function hashSeedId(seedId) {
  const str = String(seedId);
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * PRNG determinista Mulberry32: produce números pseudoaleatorios uniformes en [0, 1).
 */
export function createMulberry32(seedUint32) {
  let a = seedUint32 >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Genera un identificador reproducible de probeta con formato "PRB-XXXXX".
 */
export function generateSeedId(randomFn = Math.random) {
  const value = Math.floor(Math.max(0, Math.min(0.999999999, randomFn())) * 90000) + 10000;
  return `PRB-${value}`;
}

/**
 * Muestra normal estándar Z ~ N(0, 1) mediante transformada de Box-Muller.
 */
export function sampleStandardNormal(rng) {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Muestra lognormal estrictamente positiva con media `mean` y coeficiente de variación `cv`.
 */
export function sampleLognormal(mean, cv, rng) {
  if (mean <= 0) {
    throw new Error('La media de una distribución lognormal debe ser positiva');
  }
  if (cv <= 0) {
    return mean;
  }
  const sigmaLn = Math.sqrt(Math.log(1 + cv * cv));
  const muLn = Math.log(mean) - 0.5 * sigmaLn * sigmaLn;
  return Math.exp(muLn + sigmaLn * sampleStandardNormal(rng));
}

/**
 * Genera en segundo plano las imperfecciones físicas reproducibles de una probeta a partir de su seedId:
 * - Curvatura inicial δ0 (lognormal truncada en L/1000 mediante rechazo y remuestreo, nunca recorte).
 * - Variación lognormal ligera de la tensión de fluencia σY.
 */
export function sampleSpecimenImperfections({ seedId, L_m, sigmaY_MPa }) {
  if (!seedId || L_m <= 0 || sigmaY_MPa <= 0) {
    throw new Error('seedId, L_m y sigmaY_MPa válidos son obligatorios');
  }

  const rng = createMulberry32(hashSeedId(seedId));
  const L_mm = L_m * 1000;
  const delta0Max_mm = L_mm / DELTA0_MAX_DIVISOR;
  const delta0Mean_mm = L_mm / DELTA0_MEAN_DIVISOR;

  // Truncamiento estricto por rechazo y remuestreo (evita apilamiento en el borde L/1000)
  let delta0_mm = null;
  for (let attempt = 0; attempt < 128; attempt += 1) {
    const candidate = sampleLognormal(delta0Mean_mm, DELTA0_CV, rng);
    if (candidate > 0 && candidate <= delta0Max_mm) {
      delta0_mm = candidate;
      break;
    }
  }
  if (delta0_mm === null) {
    delta0_mm = Math.max(1e-6, rng()) * delta0Max_mm;
  }

  const sigmaYActual_MPa = sampleLognormal(sigmaY_MPa, SIGMAY_CV, rng);

  return Object.freeze({
    seedId: String(seedId),
    delta0_mm,
    sigmaY_MPa: sigmaYActual_MPa,
  });
}

/**
 * Evaluación teórica de referencia intacta (Euler + Parábola de Johnson, SI).
 * Uso interno del motor físico y pruebas unitarias; nunca se muestra resuelta al estudiante.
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
  const failureInfo = classifyFailureRegime(lambdaE, Cc);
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
    failureRegimeCode: failureInfo.code,
    failureRegimeLabel: failureInfo.label,
    sigmaEuler_MPa: sigmaEuler_Pa / 1e6,
    sigmaJohnson_MPa: sigmaJohnson_Pa / 1e6,
    sigmaCr_MPa: sigmaCr_Pa / 1e6,
    Pcr_N,
    Pcr_kN: Pcr_N / 1000,
    Pyield_kN: Pyield_N / 1000,
  };
}

/**
 * Fórmula cerrada de Ayrton-Perry (primera fluencia) para sección circular maciza
 * con curvatura inicial δ0 (mm):
 *   η = δ0·c / r² = 8·δ0 / d
 *   σ_f = [ (Fy + (1+η)·σ_e) - √((Fy + (1+η)·σ_e)² - 4·Fy·σ_e) ] / 2
 *
 * Propiedades exactas:
 * - Si δ0 = 0 (η = 0), Pf = min(Pe, Fy·A).
 * - Si δ0 > 0 (η > 0), Pf < min(Pe, Fy·A) estrictamente.
 */
export function computeAyrtonPerryCapacity({ E_GPa, sigmaY_MPa, d_mm, L_m, K, delta0_mm = 0 }) {
  if (E_GPa <= 0 || sigmaY_MPa <= 0 || d_mm <= 0 || L_m <= 0 || K <= 0) {
    throw new Error('Todos los parámetros geométricos y materiales deben ser positivos');
  }
  if (delta0_mm < 0) {
    throw new Error('La curvatura inicial δ0 no puede ser negativa');
  }

  const E_Pa = E_GPa * 1e9;
  const Fy_Pa = sigmaY_MPa * 1e6;
  const d_m = d_mm * 1e-3;
  const delta0_m = delta0_mm * 1e-3;

  const A_m2 = (Math.PI * d_m * d_m) / 4;
  const I_m4 = (Math.PI * Math.pow(d_m, 4)) / 64;
  const r_m = d_m / 4;
  const c_m = d_m / 2;
  const Le_m = K * L_m;
  const lambdaE = Le_m / r_m;

  const sigmaE_Pa = (Math.PI * Math.PI * E_Pa) / (lambdaE * lambdaE);
  const Pe_N = sigmaE_Pa * A_m2;
  const Py_N = Fy_Pa * A_m2;

  const eta = (delta0_m * c_m) / (r_m * r_m);
  const b = Fy_Pa + (1 + eta) * sigmaE_Pa;
  const discriminant = Math.max(0, b * b - 4 * Fy_Pa * sigmaE_Pa);
  const sigmaF_Pa = 0.5 * (b - Math.sqrt(discriminant));
  const Pf_N = sigmaF_Pa * A_m2;

  return {
    A_m2,
    I_m4,
    r_m,
    c_m,
    Le_m,
    lambdaE,
    eta,
    sigmaE_MPa: sigmaE_Pa / 1e6,
    Pe_N,
    Pe_kN: Pe_N / 1000,
    Py_N,
    Py_kN: Py_N / 1000,
    sigmaF_MPa: sigmaF_Pa / 1e6,
    Pf_N,
    Pf_kN: Pf_N / 1000,
  };
}

/**
 * Amplificación lateral gradual pre-falla: δ = δ0 / (1 - P / Pe).
 */
export function computeAmplifiedDeflection(delta0_mm, P_kN, Pe_kN) {
  if (delta0_mm <= 0) return 0;
  const ratio = Math.min(0.999, Math.max(0, P_kN / Pe_kN));
  return delta0_mm / (1 - ratio);
}

/**
 * Simula la respuesta física real (sin ruido de instrumentos) de una probeta
 * con imperfecciones (δ0, σY real) y carga máxima de Ayrton-Perry (Pf):
 * - Para 0 <= P_cmd <= Pf: P_real = P_cmd y δ(P) = δ0 / (1 - P/Pe).
 * - Para P_cmd > Pf: meseta física en P_real = Pf mientras continúan las deformaciones.
 * Nunca expone Pf, Pe, Pcr, σcr, Cc, λe ni la semilla.
 */
export function simulateColumnSensors(params, pressCommand_kN, specimen = null) {
  const safeCommand_kN = Math.max(0, pressCommand_kN);
  const L_mm = params.L_m * 1000;

  const activeSpecimen = specimen ?? {
    delta0_mm: L_mm / DELTA0_MEAN_DIVISOR,
    sigmaY_MPa: params.sigmaY_MPa,
  };

  const delta0_mm = Math.max(0, activeSpecimen.delta0_mm);
  const specimenSigmaY = activeSpecimen.sigmaY_MPa;

  const capacity = computeAyrtonPerryCapacity({
    E_GPa: params.E_GPa,
    sigmaY_MPa: specimenSigmaY,
    d_mm: params.d_mm,
    L_m: params.L_m,
    K: params.K,
    delta0_mm,
  });

  const E_Pa = params.E_GPa * 1e9;
  const Cc = Math.sqrt((2 * Math.PI * Math.PI * E_Pa) / (specimenSigmaY * 1e6));
  const failureInfo = classifyFailureRegime(capacity.lambdaE, Cc);
  const isShortYieldColumn = failureInfo.code === 'yielding';
  const slendernessRatio = capacity.lambdaE / Cc;

  const Pf_kN = capacity.Pf_kN;
  const Pe_kN = capacity.Pe_kN;
  const hasFailed = Pf_kN > 0 && safeCommand_kN >= Pf_kN;

  let measuredP_kN = safeCommand_kN;
  let deltaLateral_mm = 0;
  let deltaLPlastic_mm = 0;
  let bulgeRatio = 0;

  if (!hasFailed) {
    measuredP_kN = safeCommand_kN;
    deltaLateral_mm = Math.min(computeAmplifiedDeflection(delta0_mm, measuredP_kN, Pe_kN), 0.22 * L_mm);
  } else {
    // Meseta de falla exacta en Pf (ninguna probeta supera Pe ni Fy·A)
    measuredP_kN = Pf_kN;
    const excess = Math.max(0, (safeCommand_kN - Pf_kN) / Math.max(1e-9, Pf_kN));
    const deltaAtPf_mm = computeAmplifiedDeflection(delta0_mm, Pf_kN, Pe_kN);

    if (isShortYieldColumn) {
      // Columna corta/compacta (λe <= 20): falla por resistencia (cedencia), sin pandeo lateral sinusoidal
      deltaLateral_mm = deltaAtPf_mm;
      const yieldStrain = specimenSigmaY / (params.E_GPa * 1000);
      const deltaLYield_mm = yieldStrain * L_mm;
      deltaLPlastic_mm = deltaLYield_mm * (0.45 + 7.5 * excess + 42 * excess * excess);
      // Abultamiento simétrico en zona central (efecto barril)
      bulgeRatio = Math.min(0.36, 0.14 + 0.9 * excess + 2.0 * excess * excess);
    } else {
      // Pandeo inelástico (20 < λe <= λc) o elástico (λe > λc): deformada lateral modal
      const deltaPost_mm = 0.095 * L_mm * Math.sqrt(excess);
      deltaLateral_mm = Math.min(deltaAtPf_mm + deltaPost_mm, 0.22 * L_mm);

      if (slendernessRatio < 1) {
        const inelasticity = 1 - slendernessRatio;
        const yieldStrain = specimenSigmaY / (params.E_GPa * 1000);
        const deltaLYield_mm = yieldStrain * L_mm;
        deltaLPlastic_mm = deltaLYield_mm * inelasticity * (5.0 * excess + 28 * excess * excess);
      }
    }
  }

  const P_N = measuredP_kN * 1000;
  const deltaLElastic_mm = ((P_N * params.L_m) / (E_Pa * capacity.A_m2)) * 1000;
  const deltaAdded_mm = Math.max(0, deltaLateral_mm - delta0_mm);
  const deltaLBowing_mm = (Math.PI * Math.PI * deltaAdded_mm * deltaAdded_mm) / (4 * L_mm);
  const axialShortening_mm = deltaLElastic_mm + deltaLBowing_mm + deltaLPlastic_mm;

  const isYieldingVisual = hasFailed && isShortYieldColumn;
  // Sin deflexión lateral sinusoidal en falla por resistencia (cedencia)
  const visualDeflectionRatio = isYieldingVisual
    ? 0
    : Math.min(1, deltaLateral_mm / (0.065 * L_mm));

  return {
    P_kN: measuredP_kN,
    deltaLateral_mm,
    axialShortening_mm,
    visualDeflectionRatio,
    bulgeRatio,
    hasFailed,
    isYieldingVisual,
    failureRegime: hasFailed ? failureInfo.label : null,
    failureDetail: hasFailed ? failureInfo.detail : null,
  };
}

/**
 * Aplica un ruido mínimo de lectura únicamente a los valores mostrados de los sensores
 * (carga y deflexión), manteniendo intactas las propiedades físicas de la probeta.
 */
export function applySensorReadoutNoise(trueSensors, { loadScale_kN, rng = Math.random } = {}) {
  const scale = Math.max(0.2, Number(loadScale_kN) || 1);
  const noiseP = trueSensors.P_kN > 0 ? sampleStandardNormal(rng) * (scale * 0.0012) : 0;
  const noiseDelta = sampleStandardNormal(rng) * 0.02;
  const noiseAxial = trueSensors.P_kN > 0 ? sampleStandardNormal(rng) * 0.003 : 0;

  return {
    ...trueSensors,
    P_kN: trueSensors.P_kN > 0 ? Math.max(0, trueSensors.P_kN + noiseP) : 0,
    deltaLateral_mm: Math.max(0, trueSensors.deltaLateral_mm + noiseDelta),
    axialShortening_mm: trueSensors.P_kN > 0 ? Math.max(0, trueSensors.axialShortening_mm + noiseAxial) : 0,
  };
}
