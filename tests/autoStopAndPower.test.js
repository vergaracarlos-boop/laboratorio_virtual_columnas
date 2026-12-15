import test from 'node:test';
import assert from 'node:assert/strict';
import { createLabStore } from '../src/state/store.js';

test('El laboratorio inicia desactivado: el tiempo no avanza hasta pulsar Activar laboratorio', () => {
  const store = createLabStore();
  assert.equal(store.state.labRunning, false);

  for (let i = 0; i < 20; i += 1) {
    store.tick(0.05);
  }
  assert.equal(store.state.expA.elapsedTime, 0);

  // Activar y avanzar 0.5 s
  store.toggleLabRunning();
  assert.equal(store.state.labRunning, true);
  for (let i = 0; i < 10; i += 1) {
    store.tick(0.05);
  }
  assert.ok(Math.abs(store.state.expA.elapsedTime - 0.5) < 1e-6);

  // Desactivar: el tiempo queda congelado
  store.toggleLabRunning();
  assert.equal(store.state.labRunning, false);
  for (let i = 0; i < 20; i += 1) {
    store.tick(0.05);
  }
  assert.ok(Math.abs(store.state.expA.elapsedTime - 0.5) < 1e-6);
});

test('Experimento A: paro automático no dispara en perturbación estable y sí detiene en colapso inestable', () => {
  const store = createLabStore();
  // Kt=200, L=1.20 -> Pcr interno = 666.67 N
  store.setExpAParam('autoStopEnabled', true);
  store.setExpAParam('autoStopWindow_s', 1.0);
  store.setExpAParam('P_N', 300); // Subcrítico
  store.perturbExpA(1);

  for (let i = 0; i < 60; i += 1) {
    store.tick(0.05);
  }
  assert.equal(store.state.expA.autoStopTriggered, false, 'No debe activar paro en respuesta estable');
  assert.equal(store.state.labRunning, true);

  // Ahora subir sobre la carga crítica y perturbar
  store.setExpAParam('P_N', 800);
  store.perturbExpA(1);
  for (let i = 0; i < 80; i += 1) {
    store.tick(0.05);
  }
  assert.equal(store.state.expA.autoStopTriggered, true, 'Debe detener automáticamente al colapsar');
  assert.equal(store.state.labRunning, false, 'El reloj y ensayo deben quedar detenidos tras el paro');
  assert.ok(store.state.expA.autoStopReason.length > 0);
});

test('Experimento B: paro automático detiene la prensa en la meseta de pandeo sin disparar en zona elástica', () => {
  const store = createLabStore();
  store.setActiveTab('expB');
  // Acero A36, d=24 mm, L=1.50 m, Articulado-Articulado -> Pcr ≈ 14.32 kN, loadScale = 20 kN
  store.setExpBParam('autoStopEnabled', true);
  store.setExpBParam('autoStopWindow_s', 1.0);
  store.toggleExpBRamp();
  store.toggleExpBAutoLog();

  // Avanzar primeros 5 segundos (zona elástica, P sube linealmente ~4.5 kN) -> NO debe disparar
  for (let i = 0; i < 100; i += 1) {
    store.tick(0.05);
  }
  assert.equal(store.state.expB.autoStopTriggered, false, 'No debe detenerse mientras la carga sigue subiendo');
  assert.equal(store.state.expB.autoRamp, true);

  // Continuar la rampa hasta cruzar la falla y permanecer 1.0 s en la meseta
  for (let i = 0; i < 400; i += 1) {
    store.tick(0.05);
    if (store.state.expB.autoStopTriggered) break;
  }

  assert.equal(store.state.expB.autoStopTriggered, true, 'Debe detenerse automáticamente al entrar en meseta de falla');
  assert.equal(store.state.expB.autoRamp, false);
  assert.equal(store.state.expB.autoLogEnabled, false);
  assert.equal(store.state.labRunning, false);
  assert.ok(store.state.expB.sensors.deltaLateral_mm > 15, 'Debe haberse observado pandeo claro antes del paro');
});

test('Experimento B: paro automático también detecta la meseta de cedencia en columna muy corta', () => {
  const store = createLabStore();
  store.setActiveTab('expB');
  store.setExpBParam('d_mm', 60);
  store.setExpBParam('L_m', 0.3);
  store.setExpBParam('supportId', 'fixed-fixed');
  store.setExpBParam('autoStopEnabled', true);
  store.setExpBParam('autoStopWindow_s', 1.0);
  store.toggleExpBRamp();

  for (let i = 0; i < 500; i += 1) {
    store.tick(0.05);
    if (store.state.expB.autoStopTriggered) break;
  }

  assert.equal(store.state.expB.autoStopTriggered, true, 'Debe detenerse en la meseta de cedencia axial');
  assert.equal(store.state.labRunning, false);
  assert.ok(store.state.expB.sensors.axialShortening_mm > 0.5);
});
