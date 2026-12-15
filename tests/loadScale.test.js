import test from 'node:test';
import assert from 'node:assert/strict';
import { EXP_A_SCALES_N, EXP_B_SCALES_KN, selectLoadScale } from '../src/physics/loadScale.js';

test('selectLoadScale escoge peldaños discretos 1-2-5 con holgura suficiente sin acoplamiento proporcional directo', () => {
  const s1 = selectLoadScale(550, EXP_A_SCALES_N);
  const s2 = selectLoadScale(680, EXP_A_SCALES_N);
  assert.equal(s1, 1000);
  assert.equal(s2, 1000);
  assert.ok(s1 >= 550 * 1.35);

  const b1 = selectLoadScale(25, EXP_B_SCALES_KN);
  const b2 = selectLoadScale(34, EXP_B_SCALES_KN);
  assert.equal(b1, 50);
  assert.equal(b2, 50);
});

test('selectLoadScale devuelve la escala máxima si la carga de referencia supera el último peldaño', () => {
  assert.equal(selectLoadScale(50000, EXP_A_SCALES_N), EXP_A_SCALES_N[EXP_A_SCALES_N.length - 1]);
  assert.equal(selectLoadScale(5000, EXP_B_SCALES_KN), EXP_B_SCALES_KN[EXP_B_SCALES_KN.length - 1]);
});
