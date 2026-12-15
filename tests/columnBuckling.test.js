import test from 'node:test';
import assert from 'node:assert/strict';
import { MATERIALS } from '../src/data/materials.js';
import { SUPPORTS } from '../src/data/supports.js';
import { evaluateColumnTheory, simulateColumnSensors } from '../src/physics/columnBuckling.js';

test('Continuidad C0 y C1 exacta en la frontera λe = Cc (Johnson = Euler = σY/2)', () => {
  for (const mat of MATERIALS) {
    const E_Pa = mat.E_GPa * 1e9;
    const sy_Pa = mat.sigmaY_MPa * 1e6;
    const Cc = Math.sqrt((2 * Math.PI * Math.PI * E_Pa) / sy_Pa);

    // Elegir d = 20 mm, K = 1.0 y L tal que λe = 4*K*L/d = Cc
    const d_mm = 20;
    const L_m = (Cc * (d_mm * 1e-3)) / 4;

    const atCc = evaluateColumnTheory({
      E_GPa: mat.E_GPa,
      sigmaY_MPa: mat.sigmaY_MPa,
      d_mm,
      L_m,
      K: 1.0,
    });

    assert.ok(Math.abs(atCc.lambdaE - Cc) < 1e-9);
    assert.ok(Math.abs(atCc.sigmaEuler_MPa - mat.sigmaY_MPa / 2) < 1e-6);
    assert.ok(Math.abs(atCc.sigmaJohnson_MPa - mat.sigmaY_MPa / 2) < 1e-6);

    // Verificar igualdad de derivadas izquierda (Johnson) y derecha (Euler) en Cc
    const eps = 1e-3;
    const left = evaluateColumnTheory({
      E_GPa: mat.E_GPa,
      sigmaY_MPa: mat.sigmaY_MPa,
      d_mm,
      L_m: ((Cc - eps) * (d_mm * 1e-3)) / 4,
      K: 1.0,
    });
    const right = evaluateColumnTheory({
      E_GPa: mat.E_GPa,
      sigmaY_MPa: mat.sigmaY_MPa,
      d_mm,
      L_m: ((Cc + eps) * (d_mm * 1e-3)) / 4,
      K: 1.0,
    });

    const dLeft = (atCc.sigmaCr_MPa - left.sigmaCr_MPa) / eps;
    const dRight = (right.sigmaCr_MPa - atCc.sigmaCr_MPa) / eps;
    const analyticalSlope = -mat.sigmaY_MPa / Cc;

    assert.ok(Math.abs(dLeft - analyticalSlope) < 1e-3);
    assert.ok(Math.abs(dRight - analyticalSlope) < 1e-3);
  }
});

test('Relación entre condiciones de apoyo en zona elástica (K=0.5 cuadruplica Pcr, K=2.0 la reduce a 1/4)', () => {
  const baseParams = { E_GPa: 200, sigmaY_MPa: 250, d_mm: 16, L_m: 2.0 };
  const pinned = evaluateColumnTheory({ ...baseParams, K: 1.0 });
  const fixedFixed = evaluateColumnTheory({ ...baseParams, K: 0.5 });
  const fixedFree = evaluateColumnTheory({ ...baseParams, K: 2.0 });

  assert.equal(pinned.regime, 'euler');
  assert.equal(fixedFixed.regime, 'euler');
  assert.equal(fixedFree.regime, 'euler');

  assert.ok(Math.abs(fixedFixed.Pcr_kN / pinned.Pcr_kN - 4.0) < 1e-9);
  assert.ok(Math.abs(fixedFree.Pcr_kN / pinned.Pcr_kN - 0.25) < 1e-9);
});

test('Sensores en columna esbelta muestran deflexión mínima bajo Pcr y salto marcado al superarlo', () => {
  const params = { E_GPa: 200, sigmaY_MPa: 250, d_mm: 20, L_m: 2.0, K: 1.0 };
  const theory = evaluateColumnTheory(params);
  assert.equal(theory.regime, 'euler');

  const low = simulateColumnSensors(params, 0.5 * theory.Pcr_kN);
  const high = simulateColumnSensors(params, 1.1 * theory.Pcr_kN);

  assert.ok(low.deltaLateral_mm > 0 && low.deltaLateral_mm < 3.5, `A 0.5·Pcr la deflexión gradual debe ser moderada, fue ${low.deltaLateral_mm} mm`);
  assert.ok(high.deltaLateral_mm > 30.0, `A 1.1·Pcr debe observarse pandeo claro, fue ${high.deltaLateral_mm} mm`);
});

test('Sensores en columna intermedia (Parábola de Johnson) pandean por debajo de Euler', () => {
  // Acero A36 (Cc ≈ 125.7): d = 40 mm, L = 0.8 m, K = 1.0 -> λe = 80 < Cc
  const params = { E_GPa: 200, sigmaY_MPa: 250, d_mm: 40, L_m: 0.8, K: 1.0 };
  const theory = evaluateColumnTheory(params);
  assert.equal(theory.regime, 'johnson');
  assert.ok(theory.sigmaJohnson_MPa < theory.sigmaEuler_MPa);

  const pastJohnson = simulateColumnSensors(params, 1.08 * theory.Pcr_kN);
  assert.ok(pastJohnson.deltaLateral_mm > 10, `Debe observarse pandeo al cruzar Johnson, fue ${pastJohnson.deltaLateral_mm} mm`);
});

test('Sensores en columna muy corta muestran cedencia axial (ΔL y abombamiento) con δ lateral mínima', () => {
  // d = 60 mm, L = 0.30 m, K = 0.5 -> λe = 10 << Cc
  const params = { E_GPa: 200, sigmaY_MPa: 250, d_mm: 60, L_m: 0.3, K: 0.5 };
  const theory = evaluateColumnTheory(params);
  assert.equal(theory.regime, 'johnson');

  const preYield = simulateColumnSensors(params, 0.5 * theory.Pcr_kN);
  const postYield = simulateColumnSensors(params, 1.1 * theory.Pcr_kN);

  assert.ok(postYield.deltaLateral_mm < 2.0, `Columna muy corta no debe pandear ampliamente: δ=${postYield.deltaLateral_mm} mm`);
  assert.ok(postYield.axialShortening_mm > preYield.axialShortening_mm * 3.5);
  assert.ok(postYield.bulgeRatio > 0.02);
});

test('simulateColumnSensors nunca expone Pcr, σcr, Cc, λe ni régimen teórico', () => {
  const s = simulateColumnSensors({ E_GPa: 69, sigmaY_MPa: 276, d_mm: 24, L_m: 1.2, K: SUPPORTS[0].K }, 10);
  const forbidden = ['Pcr', 'Pcr_kN', 'Pcr_N', 'sigmaCr', 'sigmaCr_MPa', 'Cc', 'lambdaE', 'regime', 'Le_m'];
  for (const key of forbidden) {
    assert.equal(key in s, false, `La salida de sensores no debe exponer "${key}"`);
  }
});
