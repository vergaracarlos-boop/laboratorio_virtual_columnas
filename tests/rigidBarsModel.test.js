import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLateralPerturbation,
  computeCriticalLoadRigidBars,
  createRigidBarsState,
  radToDeg,
  readRigidBarsSensors,
  stepRigidBars,
} from '../src/physics/rigidBarsModel.js';

test('computeCriticalLoadRigidBars cumple exactamente Pcr = 4*Kt/L', () => {
  assert.equal(computeCriticalLoadRigidBars({ Kt: 200, L: 1.0 }), 800);
  assert.equal(computeCriticalLoadRigidBars({ Kt: 150, L: 1.5 }), 400);
  assert.ok(Math.abs(computeCriticalLoadRigidBars({ Kt: 500, L: 2.5 }) - 800) < 1e-12);
});

test('Experimento A: con P < Pcr una perturbación lateral retorna de forma estable hacia 0°', () => {
  const Kt = 200;
  const L = 1.0;
  const Pcr = computeCriticalLoadRigidBars({ Kt, L }); // 800 N
  const P = 0.5 * Pcr; // 400 N

  let state = createRigidBarsState(0);
  state = applyLateralPerturbation(state, 1, 1.8);

  // Simular 4 segundos de respuesta libre amortiguada
  for (let i = 0; i < 400; i += 1) {
    state = stepRigidBars(state, 0.01, { Kt, L, P, theta0Deg: 0 });
  }

  assert.ok(Math.abs(radToDeg(state.theta)) < 1.0, `Se esperaba retorno estable, quedó θ=${radToDeg(state.theta)}°`);
});

test('Experimento A: con P > Pcr una perturbación lateral diverge de forma simétrica (izquierda/derecha)', () => {
  const Kt = 200;
  const L = 1.0;
  const Pcr = computeCriticalLoadRigidBars({ Kt, L });
  const P = 1.2 * Pcr;

  let rightState = applyLateralPerturbation(createRigidBarsState(0), 1, 1.2);
  let leftState = applyLateralPerturbation(createRigidBarsState(0), -1, 1.2);

  for (let i = 0; i < 300; i += 1) {
    rightState = stepRigidBars(rightState, 0.01, { Kt, L, P, theta0Deg: 0 });
    leftState = stepRigidBars(leftState, 0.01, { Kt, L, P, theta0Deg: 0 });
  }

  assert.ok(radToDeg(rightState.theta) > 35, `Esperaba colapso derecho, θ=${radToDeg(rightState.theta)}°`);
  assert.ok(radToDeg(leftState.theta) < -35, `Esperaba colapso izquierdo, θ=${radToDeg(leftState.theta)}°`);
  assert.ok(Math.abs(rightState.theta + leftState.theta) < 1e-6, 'La respuesta izquierda/derecha debe ser simétrica');
});

test('readRigidBarsSensors devuelve solo lecturas crudas sin exponer Pcr ni etiquetas de estabilidad', () => {
  const state = createRigidBarsState(10);
  const sensors = readRigidBarsSensors(state, { L: 1.2, P: 250 });

  assert.deepEqual(Object.keys(sensors).sort(), ['P_N', 'deltaCentral_mm', 'theta_deg', 'topDrop_mm']);
  assert.equal(sensors.P_N, 250);
  assert.ok(Math.abs(sensors.theta_deg - 10) < 1e-9);
  const expectedDeltaMm = 0.6 * Math.sin((10 * Math.PI) / 180) * 1000;
  assert.ok(Math.abs(sensors.deltaCentral_mm - expectedDeltaMm) < 1e-9);
});
