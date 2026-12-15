import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrialLog, EXP_A_COLUMNS, EXP_B_COLUMNS } from '../src/state/trialLog.js';

test('Las columnas de registro solo contienen datos experimentales crudos (sin cálculos resueltos)', () => {
  const forbiddenLabels = ['Pcr', 'σcr', 'Cc', 'λe', 'Le', 'K ', 'Zona', 'Euler', 'Johnson', 'Estabilidad'];
  const allLabels = [...EXP_A_COLUMNS, ...EXP_B_COLUMNS].map((c) => c.label);

  for (const label of allLabels) {
    for (const bad of forbiddenLabels) {
      assert.equal(label.includes(bad), false, `Encabezado prohibido detectado: "${label}"`);
    }
  }
});

test('createTrialLog permite agregar, renumerar al eliminar y limpiar ensayos por experimento', () => {
  const log = createTrialLog();

  const a1 = log.addExpARecord({
    Kt_Nm_rad: 200,
    L_m: 1.2,
    theta0_deg: 0,
    P_N: 650.4,
    theta_deg: 12.3,
    deltaCentral_mm: 127.8,
  });
  const a2 = log.addExpARecord({
    Kt_Nm_rad: 300,
    L_m: 1.2,
    theta0_deg: 0.5,
    P_N: 980.0,
    theta_deg: 31.2,
    deltaCentral_mm: 310.7,
  });

  log.addExpBRecord({
    material: 'Acero A36',
    E_GPa: 200,
    sigmaY_MPa: 250,
    support: 'Articulado–Articulado',
    d_mm: 24,
    L_m: 1.5,
    P_kN: 14.32,
    deltaLateral_mm: 11.4,
    axialShortening_mm: 0.28,
  });

  assert.equal(log.count('expA'), 2);
  assert.equal(log.count('expB'), 1);

  assert.equal(log.removeRecord('expA', a1.id), true);
  const remainingA = log.getRecords('expA');
  assert.equal(remainingA.length, 1);
  assert.equal(remainingA[0].id, a2.id);
  assert.equal(remainingA[0].index, 1);

  log.clear('expB');
  assert.equal(log.count('expB'), 0);
  assert.equal(log.count('expA'), 1);
});
