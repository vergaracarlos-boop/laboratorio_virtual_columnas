import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySensorReadoutNoise,
  classifyFailureRegime,
  computeAmplifiedDeflection,
  computeAyrtonPerryCapacity,
  createMulberry32,
  evaluateColumnTheory,
  generateSeedId,
  hashSeedId,
  sampleSpecimenImperfections,
  simulateColumnSensors,
} from '../src/physics/columnBuckling.js';
import { createLabStore } from '../src/state/store.js';
import { EXP_B_COLUMNS, EXP_B_CSV_COLUMNS } from '../src/state/trialLog.js';
import { serializeToCsv } from '../src/export/csvExporter.js';

test('(a) Con imperfecciones en 0 (δ0 = 0), la resistencia de Ayrton-Perry coincide exactamente con min(Pe, Fy·A)', () => {
  const cases = [
    // Columna esbelta (gobierna Pe)
    { E_GPa: 200, sigmaY_MPa: 250, d_mm: 20, L_m: 2.0, K: 1.0 },
    // Columna intermedia (cerca de Pe ≈ Fy·A)
    { E_GPa: 200, sigmaY_MPa: 250, d_mm: 36, L_m: 0.8, K: 1.0 },
    // Columna corta (gobierna Fy·A)
    { E_GPa: 200, sigmaY_MPa: 250, d_mm: 60, L_m: 0.3, K: 0.5 },
    // Aluminio empotrado-libre
    { E_GPa: 69, sigmaY_MPa: 276, d_mm: 30, L_m: 1.0, K: 2.0 },
  ];

  for (const params of cases) {
    const cap = computeAyrtonPerryCapacity({ ...params, delta0_mm: 0 });
    const expectedMin = Math.min(cap.Pe_kN, cap.Py_kN);
    assert.ok(
      Math.abs(cap.Pf_kN - expectedMin) < 1e-9,
      `Con δ0=0 se esperaba min(Pe, Fy·A)=${expectedMin}, pero se obtuvo ${cap.Pf_kN}`,
    );
  }
});

test('(b) Ninguna probeta con imperfecciones supera Pe ni Fy·A (fórmula de Ayrton-Perry y meseta de carga)', () => {
  const configurations = [
    { E_GPa: 200, sigmaY_MPa: 250, d_mm: 24, L_m: 1.5, K: 1.0 },
    { E_GPa: 200, sigmaY_MPa: 345, d_mm: 40, L_m: 1.0, K: 1.0 },
    { E_GPa: 69, sigmaY_MPa: 276, d_mm: 50, L_m: 0.4, K: 0.5 },
    { E_GPa: 105, sigmaY_MPa: 200, d_mm: 18, L_m: 1.8, K: 2.0 },
  ];

  for (const cfg of configurations) {
    for (let i = 0; i < 60; i += 1) {
      const seedId = `PRB-${10000 + i * 137}`;
      const specimen = sampleSpecimenImperfections({
        seedId,
        L_m: cfg.L_m,
        sigmaY_MPa: cfg.sigmaY_MPa,
      });
      const cap = computeAyrtonPerryCapacity({
        ...cfg,
        sigmaY_MPa: specimen.sigmaY_MPa,
        delta0_mm: specimen.delta0_mm,
      });

      assert.ok(cap.Pf_kN < cap.Pe_kN, `${seedId}: Pf (${cap.Pf_kN}) superó Pe (${cap.Pe_kN})`);
      assert.ok(cap.Pf_kN < cap.Py_kN, `${seedId}: Pf (${cap.Pf_kN}) superó Fy·A (${cap.Py_kN})`);

      // Incluso forzando un avance de prensa por encima de Pf, la carga física real no supera Pe ni Fy·A
      const postFailure = simulateColumnSensors(cfg, cap.Pf_kN * 1.4, specimen);
      assert.ok(postFailure.P_kN <= cap.Pf_kN + 1e-12);
      assert.ok(postFailure.P_kN < cap.Pe_kN);
      assert.ok(postFailure.P_kN < cap.Py_kN);
    }
  }
});

test('(c) Reproducibilidad exacta: misma semilla y mismos parámetros producen exactamente la misma carga de falla', () => {
  const params = { E_GPa: 200, sigmaY_MPa: 250, d_mm: 24, L_m: 1.5, K: 1.0 };
  const seedId = 'PRB-48291';

  const s1 = sampleSpecimenImperfections({ seedId, L_m: params.L_m, sigmaY_MPa: params.sigmaY_MPa });
  const s2 = sampleSpecimenImperfections({ seedId, L_m: params.L_m, sigmaY_MPa: params.sigmaY_MPa });

  assert.deepEqual(s1, s2);

  const cap1 = computeAyrtonPerryCapacity({ ...params, sigmaY_MPa: s1.sigmaY_MPa, delta0_mm: s1.delta0_mm });
  const cap2 = computeAyrtonPerryCapacity({ ...params, sigmaY_MPa: s2.sigmaY_MPa, delta0_mm: s2.delta0_mm });

  assert.equal(cap1.Pf_kN, cap2.Pf_kN);
  assert.equal(cap1.eta, cap2.eta);

  // Semillas distintas generan probetas distintas
  const sOther = sampleSpecimenImperfections({ seedId: 'PRB-91827', L_m: params.L_m, sigmaY_MPa: params.sigmaY_MPa });
  assert.notEqual(s1.delta0_mm, sOther.delta0_mm);
});

test('Truncamiento por rechazo y remuestreo: δ0 siempre está en (0, L/1000] sin apilamiento en el límite', () => {
  const L_m = 1.5;
  const maxAllowed_mm = (L_m * 1000) / 1000; // 1.5 mm
  let exactBoundaryHits = 0;

  for (let i = 0; i < 1000; i += 1) {
    const seedId = `PRB-${20000 + i}`;
    const sp = sampleSpecimenImperfections({ seedId, L_m, sigmaY_MPa: 250 });
    assert.ok(sp.delta0_mm > 0 && sp.delta0_mm <= maxAllowed_mm, `δ0 fuera de rango: ${sp.delta0_mm}`);
    if (Math.abs(sp.delta0_mm - maxAllowed_mm) < 1e-9) {
      exactBoundaryHits += 1;
    }
  }

  assert.equal(exactBoundaryHits, 0, 'El truncamiento debe ser por rechazo y remuestreo, no por recorte en L/1000');
});

test('Deflexión gradual δ = δ0 / (1 - P/Pe), monotonía de Ayrton-Perry y separación del ruido de sensores', () => {
  const params = { E_GPa: 200, sigmaY_MPa: 250, d_mm: 24, L_m: 1.5, K: 1.0 };
  const specimen = sampleSpecimenImperfections({ seedId: 'PRB-48291', L_m: params.L_m, sigmaY_MPa: params.sigmaY_MPa });
  const cap = computeAyrtonPerryCapacity({ ...params, sigmaY_MPa: specimen.sigmaY_MPa, delta0_mm: specimen.delta0_mm });

  // Verificar δ = δ0 / (1 - P/Pe) en cargas bajas e intermedias pre-falla
  for (const frac of [0, 0.25, 0.5, 0.8]) {
    const P = cap.Pf_kN * frac;
    const trueRead = simulateColumnSensors(params, P, specimen);
    const expectedDelta = computeAmplifiedDeflection(specimen.delta0_mm, P, cap.Pe_kN);
    assert.ok(Math.abs(trueRead.deltaLateral_mm - expectedDelta) < 1e-9);
  }

  // Monotonía: a mayor δ0, menor carga de falla Pf
  const capSmall = computeAyrtonPerryCapacity({ ...params, delta0_mm: 0.4 });
  const capLarge = computeAyrtonPerryCapacity({ ...params, delta0_mm: 1.2 });
  assert.ok(capLarge.Pf_kN < capSmall.Pf_kN);

  // Separación física: el ruido de lectura no altera los sensores reales ni las propiedades de la probeta
  const trueAtHalf = simulateColumnSensors(params, cap.Pf_kN * 0.5, specimen);
  const snapshotBefore = { ...trueAtHalf };
  const noisyRng = createMulberry32(hashSeedId('NOISE-1'));
  const noisy = applySensorReadoutNoise(trueAtHalf, { loadScale_kN: 20, rng: noisyRng });

  assert.deepEqual(trueAtHalf, snapshotBefore, 'El ruido no debe mutar el objeto físico');
  assert.ok(Math.abs(noisy.P_kN - trueAtHalf.P_kN) < 0.2, 'El ruido de carga debe ser mínimo');
  assert.ok(Math.abs(noisy.deltaLateral_mm - trueAtHalf.deltaLateral_mm) < 0.2, 'El ruido de deflexión debe ser mínimo');

  // Curva teórica de referencia Euler + Johnson intacta
  const ref = evaluateColumnTheory(params);
  assert.ok(ref.Pcr_kN > 0 && ref.Cc > 0);
});

test('Semilla oculta PRB-XXXXX en store y exportación exclusiva como última columna técnica seed_id del CSV', () => {
  // La tabla visible NO debe incluir seed_id ni parámetros de imperfección
  assert.equal(EXP_B_COLUMNS.some((c) => c.key === 'seed_id' || c.label === 'seed_id'), false);
  // La exportación CSV SÍ incluye seed_id como última columna técnica
  assert.equal(EXP_B_CSV_COLUMNS[EXP_B_CSV_COLUMNS.length - 1].key, 'seed_id');
  assert.equal(EXP_B_CSV_COLUMNS[EXP_B_CSV_COLUMNS.length - 1].label, 'seed_id');

  const store = createLabStore();
  store.setActiveTab('expB');
  const initialSeed = store.state.expB.specimen.seedId;
  assert.match(initialSeed, /^PRB-\d{5}$/);
  assert.match(generateSeedId(() => 0.425), /^PRB-\d{5}$/);

  store.setExpBParam('P_kN', 5);
  store.recordExpBMeasurement();

  // Cambiar diámetro genera una nueva probeta en segundo plano
  store.setExpBParam('d_mm', 30);
  assert.match(store.state.expB.specimen.seedId, /^PRB-\d{5}$/);

  const rows = store.trialLog.getRecords('expB');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].seed_id, initialSeed);

  const csv = serializeToCsv(EXP_B_CSV_COLUMNS, rows, { delimiter: ',', includeBom: false });
  const lines = csv.trim().split('\r\n');
  assert.ok(lines[0].endsWith(',Régimen,seed_id'), `Últimas columnas del CSV deben ser Régimen y seed_id: ${lines[0]}`);
  assert.ok(lines[1].endsWith(`,Sin falla,${initialSeed}`), `Últimos valores deben ser Sin falla y ${initialSeed}: ${lines[1]}`);
});

test('Clasificación de regímenes de falla (λe <= 20 cedencia, 20 < λe <= λc Johnson, λe > λc Euler) y efecto barril', () => {
  const lambdaC = 125.66;
  assert.equal(classifyFailureRegime(10, lambdaC).label, 'Falla por resistencia (cedencia)');
  assert.equal(classifyFailureRegime(20, lambdaC).label, 'Falla por resistencia (cedencia)');
  assert.ok(classifyFailureRegime(20, lambdaC).detail.includes('σY'));
  assert.equal(classifyFailureRegime(20.1, lambdaC).label, 'Pandeo inelástico (Johnson)');
  assert.equal(classifyFailureRegime(lambdaC, lambdaC).label, 'Pandeo inelástico (Johnson)');
  assert.equal(classifyFailureRegime(lambdaC + 0.1, lambdaC).label, 'Pandeo elástico (Euler)');

  // Columna corta/compacta (Acero A36, d=60 mm, L=0.30 m, K=0.5 -> λe = 10 <= 20)
  const shortParams = { E_GPa: 200, sigmaY_MPa: 250, d_mm: 60, L_m: 0.3, K: 0.5 };
  const shortSp = sampleSpecimenImperfections({ seedId: 'PRB-48291', L_m: 0.3, sigmaY_MPa: 250 });
  const shortCap = computeAyrtonPerryCapacity({ ...shortParams, sigmaY_MPa: shortSp.sigmaY_MPa, delta0_mm: shortSp.delta0_mm });

  // Antes de la falla no revela régimen ni activa efecto barril
  const preShort = simulateColumnSensors(shortParams, shortCap.Pf_kN * 0.5, shortSp);
  assert.equal(preShort.hasFailed, false);
  assert.equal(preShort.failureRegime, null);
  assert.equal(preShort.isYieldingVisual, false);
  assert.equal(preShort.bulgeRatio, 0);

  // Al alcanzar la falla: efecto barril simétrico SIN deflexión lateral sinusoidal
  const failShort = simulateColumnSensors(shortParams, shortCap.Pf_kN * 1.1, shortSp);
  assert.equal(failShort.hasFailed, true);
  assert.equal(failShort.failureRegime, 'Falla por resistencia (cedencia)');
  assert.equal(failShort.isYieldingVisual, true);
  assert.equal(failShort.visualDeflectionRatio, 0);
  assert.ok(failShort.bulgeRatio > 0.14);

  // Columna intermedia (20 < λe <= λc): pandeo inelástico con deformada lateral sinusoidal y sin barril
  const midParams = { E_GPa: 200, sigmaY_MPa: 250, d_mm: 40, L_m: 0.8, K: 1.0 }; // λe = 80
  const midSp = sampleSpecimenImperfections({ seedId: 'PRB-48291', L_m: 0.8, sigmaY_MPa: 250 });
  const midCap = computeAyrtonPerryCapacity({ ...midParams, sigmaY_MPa: midSp.sigmaY_MPa, delta0_mm: midSp.delta0_mm });
  const failMid = simulateColumnSensors(midParams, midCap.Pf_kN * 1.1, midSp);
  assert.equal(failMid.failureRegime, 'Pandeo inelástico (Johnson)');
  assert.equal(failMid.isYieldingVisual, false);
  assert.equal(failMid.bulgeRatio, 0);
  assert.ok(failMid.visualDeflectionRatio > 0.2);

  // Columna esbelta (λe > λc): pandeo elástico con deformada lateral sinusoidal y sin barril
  const slenderParams = { E_GPa: 200, sigmaY_MPa: 250, d_mm: 24, L_m: 1.5, K: 1.0 }; // λe = 250
  const slenderSp = sampleSpecimenImperfections({ seedId: 'PRB-48291', L_m: 1.5, sigmaY_MPa: 250 });
  const slenderCap = computeAyrtonPerryCapacity({ ...slenderParams, sigmaY_MPa: slenderSp.sigmaY_MPa, delta0_mm: slenderSp.delta0_mm });
  const failSlender = simulateColumnSensors(slenderParams, slenderCap.Pf_kN * 1.1, slenderSp);
  assert.equal(failSlender.failureRegime, 'Pandeo elástico (Euler)');
  assert.equal(failSlender.isYieldingVisual, false);
  assert.equal(failSlender.bulgeRatio, 0);
  assert.ok(failSlender.visualDeflectionRatio > 0.5);

  // Verificar columna Régimen en CSV tras falla por resistencia en store
  const store = createLabStore();
  store.setActiveTab('expB');
  store.setExpBParam('d_mm', 60);
  store.setExpBParam('L_m', 0.3);
  store.setExpBParam('supportId', 'fixed-fixed');
  store.setExpBParam('P_kN', store.state.expB.loadScale_kN);
  store.recordExpBMeasurement();

  const rows = store.trialLog.getRecords('expB');
  const csv = serializeToCsv(EXP_B_CSV_COLUMNS, rows, { delimiter: ',', includeBom: false });
  assert.ok(csv.includes('Falla por resistencia (cedencia)'));
  assert.ok(csv.trim().split('\r\n')[0].endsWith(',Régimen,seed_id'));
});
