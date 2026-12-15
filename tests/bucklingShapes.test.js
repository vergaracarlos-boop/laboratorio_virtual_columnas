import test from 'node:test';
import assert from 'node:assert/strict';
import { SUPPORTS } from '../src/data/supports.js';
import { evaluateBucklingShape, getSensorPositionXi } from '../src/physics/bucklingShapes.js';

test('Todas las formas modales cumplen normalización max |w(ξ)| = 1 en la posición del sensor LVDT', () => {
  for (const sup of SUPPORTS) {
    const xiMax = getSensorPositionXi(sup.id);
    const valAtMax = evaluateBucklingShape(sup.id, xiMax);
    assert.ok(Math.abs(valAtMax - 1) < 1e-9, `${sup.id}: w(ξmax) = ${valAtMax}`);

    for (let i = 0; i <= 200; i += 1) {
      const xi = i / 200;
      const w = evaluateBucklingShape(sup.id, xi);
      assert.ok(w >= -1e-9 && w <= 1 + 1e-9, `${sup.id} en ξ=${xi}: w=${w}`);
    }
  }
});

test('Condiciones de frontera exactas en extremos articulados, empotrados y libres', () => {
  const eps = 1e-5;

  // Articulado–Articulado: w(0) = 0, w(1) = 0
  assert.ok(Math.abs(evaluateBucklingShape('pinned-pinned', 0)) < 1e-12);
  assert.ok(Math.abs(evaluateBucklingShape('pinned-pinned', 1)) < 1e-12);

  // Empotrado–Libre: w(0) = 0, w'(0) = 0, w(1) = 1
  assert.ok(Math.abs(evaluateBucklingShape('fixed-free', 0)) < 1e-12);
  assert.ok(Math.abs((evaluateBucklingShape('fixed-free', eps) - 0) / eps) < 1e-4);
  assert.ok(Math.abs(evaluateBucklingShape('fixed-free', 1) - 1) < 1e-12);

  // Empotrado–Empotrado: w(0) = 0, w'(0) = 0, w(1) = 0, w'(1) = 0
  assert.ok(Math.abs(evaluateBucklingShape('fixed-fixed', 0)) < 1e-12);
  assert.ok(Math.abs((evaluateBucklingShape('fixed-fixed', eps) - 0) / eps) < 1e-4);
  assert.ok(Math.abs(evaluateBucklingShape('fixed-fixed', 1)) < 1e-12);
  assert.ok(Math.abs((evaluateBucklingShape('fixed-fixed', 1) - evaluateBucklingShape('fixed-fixed', 1 - eps)) / eps) < 1e-4);

  // Empotrado–Articulado: w(0) = 0, w'(0) = 0, w(1) = 0
  assert.ok(Math.abs(evaluateBucklingShape('fixed-pinned', 0)) < 1e-12);
  assert.ok(Math.abs((evaluateBucklingShape('fixed-pinned', eps) - 0) / eps) < 1e-4);
  assert.ok(Math.abs(evaluateBucklingShape('fixed-pinned', 1)) < 1e-12);
});
