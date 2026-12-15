/**
 * Experimento A — Modelo de dos barras rígidas (longitud L/2 c/u)
 * con resorte torsional Kt en la rótula central (Beer & Johnston, Sección 10.1).
 *
 * Umbral crítico analítico interno: Pcr = 4 * Kt / L.
 * Dinámica angular amortiguada:
 *   θ'' + 2·ζ·ω0·θ' + ω0²·[(θ - θ0) - (P·L / (4·Kt))·sin(θ)] = 0
 */

export const MAX_THETA_DEG = 55;
export const MAX_THETA_RAD = (MAX_THETA_DEG * Math.PI) / 180;
export const DEFAULT_NATURAL_OMEGA = 10; // rad/s (frecuencia natural descargada observable)
export const DEFAULT_DAMPING_RATIO = 0.16;

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

/**
 * Carga crítica analítica interna (N). Uso interno del motor físico y pruebas unitarias.
 */
export function computeCriticalLoadRigidBars({ Kt, L }) {
  if (Kt <= 0 || L <= 0) {
    throw new Error('Kt y L deben ser estrictamente positivos');
  }
  return (4 * Kt) / L;
}

export function createRigidBarsState(theta0Deg = 0) {
  const theta0Rad = clampTheta(degToRad(theta0Deg));
  return {
    theta: theta0Rad,
    omega: 0,
  };
}

export function clampTheta(thetaRad) {
  return Math.max(-MAX_THETA_RAD, Math.min(MAX_THETA_RAD, thetaRad));
}

function angularAcceleration(theta, omega, params) {
  const { Kt, L, P, theta0Deg = 0, omega0 = DEFAULT_NATURAL_OMEGA, zeta = DEFAULT_DAMPING_RATIO } = params;
  const theta0Rad = degToRad(theta0Deg);
  const Pcr = computeCriticalLoadRigidBars({ Kt, L });
  const loadRatio = P / Pcr;
  return -2 * zeta * omega0 * omega - omega0 * omega0 * ((theta - theta0Rad) - loadRatio * Math.sin(theta));
}

function rk4Substep(state, dt, params) {
  const { theta, omega } = state;

  const k1Theta = omega;
  const k1Omega = angularAcceleration(theta, omega, params);

  const k2Theta = omega + 0.5 * dt * k1Omega;
  const k2Omega = angularAcceleration(theta + 0.5 * dt * k1Theta, k2Theta, params);

  const k3Theta = omega + 0.5 * dt * k2Omega;
  const k3Omega = angularAcceleration(theta + 0.5 * dt * k2Theta, k3Theta, params);

  const k4Theta = omega + dt * k3Omega;
  const k4Omega = angularAcceleration(theta + dt * k3Theta, k4Theta, params);

  let nextTheta = theta + (dt / 6) * (k1Theta + 2 * k2Theta + 2 * k3Theta + k4Theta);
  let nextOmega = omega + (dt / 6) * (k1Omega + 2 * k2Omega + 2 * k3Omega + k4Omega);

  if (nextTheta >= MAX_THETA_RAD) {
    nextTheta = MAX_THETA_RAD;
    if (nextOmega > 0) nextOmega = 0;
  } else if (nextTheta <= -MAX_THETA_RAD) {
    nextTheta = -MAX_THETA_RAD;
    if (nextOmega < 0) nextOmega = 0;
  }

  return { theta: nextTheta, omega: nextOmega };
}

/**
 * Avanza la dinámica temporal del mecanismo de dos barras mediante subpasos RK4 estables.
 */
export function stepRigidBars(state, dtSeconds, params) {
  if (dtSeconds <= 0) {
    return { ...state };
  }
  const safeDt = Math.min(dtSeconds, 0.05);
  const maxSubstep = 0.004;
  const steps = Math.max(1, Math.ceil(safeDt / maxSubstep));
  const h = safeDt / steps;

  let current = { theta: state.theta, omega: state.omega };
  for (let i = 0; i < steps; i += 1) {
    current = rk4Substep(current, h, params);
  }
  return current;
}

/**
 * Aplica una perturbación lateral calibrada (direction = +1 derecha, -1 izquierda).
 */
export function applyLateralPerturbation(state, direction = 1, impulseRadPerSec = 1.6) {
  const dir = direction >= 0 ? 1 : -1;
  const nudgeTheta = Math.abs(state.theta) < 0.005 ? dir * 0.015 : 0;
  return {
    theta: clampTheta(state.theta + nudgeTheta),
    omega: state.omega + dir * Math.abs(impulseRadPerSec),
  };
}

/**
 * Lecturas crudas de los instrumentos del banco del Experimento A.
 * No incluye Pcr ni etiquetas de estabilidad resueltas.
 */
export function readRigidBarsSensors(state, { L, P }) {
  const thetaDeg = radToDeg(state.theta);
  const deltaCentral_mm = (L / 2) * Math.sin(state.theta) * 1000;
  const topDrop_mm = L * (1 - Math.cos(state.theta)) * 1000;
  return {
    P_N: P,
    theta_deg: thetaDeg,
    deltaCentral_mm,
    topDrop_mm,
  };
}
