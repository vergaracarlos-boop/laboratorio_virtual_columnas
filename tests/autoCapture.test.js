import test from 'node:test';
import assert from 'node:assert/strict';
import { createLabStore } from '../src/state/store.js';

test('Captura automática en Experimento A registra muestras periódicas cada Δt', () => {
  const store = createLabStore();
  store.setExpAAutoLogInterval(0.5);
  store.setExpAParam('P_N', 300);
  store.perturbExpA(1);

  // Al iniciar captura automática toma la primera muestra inmediata
  store.toggleExpAAutoLog();
  assert.equal(store.state.expA.autoLogEnabled, true);
  assert.equal(store.trialLog.count('expA'), 1);

  // Avanzar 1.5 s en pasos de 0.05 s -> debe sumar exactamente 3 muestras adicionales (total 4)
  for (let i = 0; i < 30; i += 1) {
    store.tick(0.05);
  }

  const rows = store.trialLog.getRecords('expA');
  assert.equal(rows.length, 4);
  assert.ok(Math.abs(rows[0].t_s - 0) < 0.01);
  assert.ok(Math.abs(rows[1].t_s - 0.5) < 0.06);
  assert.ok(Math.abs(rows[2].t_s - 1.0) < 0.06);
  assert.ok(Math.abs(rows[3].t_s - 1.5) < 0.06);

  // Detener captura: nuevos ticks no deben agregar filas
  store.toggleExpAAutoLog();
  assert.equal(store.state.expA.autoLogEnabled, false);
  for (let i = 0; i < 20; i += 1) {
    store.tick(0.05);
  }
  assert.equal(store.trialLog.count('expA'), 4);
});

test('Captura automática en Experimento B funciona junto con rampa gradual y se detiene al cambiar probeta o pestaña', () => {
  const store = createLabStore();
  store.setActiveTab('expB');
  store.setExpBAutoLogInterval(0.2);

  store.toggleExpBRamp();
  store.toggleExpBAutoLog();
  assert.equal(store.trialLog.count('expB'), 1);

  // Avanzar 0.6 s en pasos de 0.05 s -> +3 muestras (total 4) con P creciente
  for (let i = 0; i < 12; i += 1) {
    store.tick(0.05);
  }

  const rows = store.trialLog.getRecords('expB');
  assert.equal(rows.length, 4);
  assert.ok(rows[3].P_kN > rows[0].P_kN, 'La carga P registrada debe crecer durante la rampa');

  // Cambiar de apoyo detiene la captura automática y descarga a 0
  store.setExpBParam('supportId', 'fixed-free');
  assert.equal(store.state.expB.autoLogEnabled, false);
  assert.equal(store.state.expB.P_kN, 0);

  // Reactivar y cambiar de pestaña debe detener la captura automática
  store.toggleExpBAutoLog();
  assert.equal(store.state.expB.autoLogEnabled, true);
  store.setActiveTab('expA');
  assert.equal(store.state.expB.autoLogEnabled, false);
});
