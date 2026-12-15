import { getMaterialById } from '../data/materials.js';
import { getSupportById } from '../data/supports.js';
import {
  EXP_A_SCALES_N,
  EXP_B_SCALES_KN,
  selectLoadScale,
} from '../physics/loadScale.js';
import {
  applyLateralPerturbation,
  clampTheta,
  computeCriticalLoadRigidBars,
  createRigidBarsState,
  degToRad,
  readRigidBarsSensors,
  stepRigidBars,
} from '../physics/rigidBarsModel.js';
import {
  evaluateColumnTheory,
  simulateColumnSensors,
} from '../physics/columnBuckling.js';
import { createTrialLog } from './trialLog.js';

const EXP_A_HISTORY_SECONDS = 15;
const EXP_A_SAMPLE_INTERVAL = 0.025; // 40 Hz en el registrador θ(t)
export const AUTO_LOG_INTERVALS_S = Object.freeze([0.2, 0.5, 1.0, 2.0]);
export const MAX_AUTO_LOG_RECORDS = 500;

export function createLabStore() {
  const listeners = new Set();
  const trialLog = createTrialLog();

  // Parámetros iniciales del Experimento A
  const initialExpA = {
    Kt: 200, // N·m/rad
    L: 1.2, // m
    theta0Deg: 0, // °
    P_N: 0,
    loadScale_N: 1000,
    autoRamp: false,
    autoLogEnabled: false,
    autoLogInterval_s: 0.5,
    autoLogAccumulator: 0,
    isDragging: false,
    simState: createRigidBarsState(0),
    elapsedTime: 0,
    sampleAccumulator: 0,
    timeSeries: [{ t: 0, thetaDeg: 0 }],
    perturbationArrow: { dir: 0, ttl: 0 },
  };
  initialExpA.loadScale_N = selectLoadScale(
    computeCriticalLoadRigidBars({ Kt: initialExpA.Kt, L: initialExpA.L }),
    EXP_A_SCALES_N,
  );

  // Parámetros iniciales del Experimento B
  const initialExpB = {
    materialId: 'acero-a36',
    supportId: 'pinned-pinned',
    d_mm: 24,
    L_m: 1.5,
    P_kN: 0,
    loadScale_kN: 100,
    autoRamp: false,
    autoLogEnabled: false,
    autoLogInterval_s: 0.5,
    autoLogAccumulator: 0,
    elapsedTime: 0,
    daqChannel: 'P_delta', // 'P_delta' | 'P_dL'
    sensors: {
      P_kN: 0,
      deltaLateral_mm: 0,
      axialShortening_mm: 0,
      visualDeflectionRatio: 0,
      bulgeRatio: 0,
    },
    daqTrace: [{ P_kN: 0, delta_mm: 0, dL_mm: 0 }],
    recordedPoints: [],
  };

  const state = {
    activeTab: 'expA', // 'expA' | 'expB'
    csvDelimiter: ',',
    expA: initialExpA,
    expB: initialExpB,
  };

  function computeExpBScale() {
    const material = getMaterialById(state.expB.materialId);
    const support = getSupportById(state.expB.supportId);
    const internal = evaluateColumnTheory({
      E_GPa: material.E_GPa,
      sigmaY_MPa: material.sigmaY_MPa,
      d_mm: state.expB.d_mm,
      L_m: state.expB.L_m,
      K: support.K,
    });
    return selectLoadScale(internal.Pcr_kN, EXP_B_SCALES_KN);
  }

  function refreshExpBSensors(appendTrace = true) {
    const material = getMaterialById(state.expB.materialId);
    const support = getSupportById(state.expB.supportId);
    const sensors = simulateColumnSensors(
      {
        E_GPa: material.E_GPa,
        sigmaY_MPa: material.sigmaY_MPa,
        d_mm: state.expB.d_mm,
        L_m: state.expB.L_m,
        K: support.K,
      },
      state.expB.P_kN,
    );
    state.expB.sensors = sensors;

    if (appendTrace) {
      const trace = state.expB.daqTrace;
      const last = trace[trace.length - 1];
      const movedEnough =
        !last ||
        Math.abs(last.P_kN - sensors.P_kN) >= state.expB.loadScale_kN * 0.002 ||
        Math.abs(last.delta_mm - sensors.deltaLateral_mm) >= 0.08 ||
        Math.abs(last.dL_mm - sensors.axialShortening_mm) >= 0.01;
      if (movedEnough) {
        trace.push({
          P_kN: sensors.P_kN,
          delta_mm: sensors.deltaLateral_mm,
          dL_mm: sensors.axialShortening_mm,
        });
        if (trace.length > 600) {
          trace.shift();
        }
      }
    }
  }

  // Inicializar escala y sensores Exp. B
  state.expB.loadScale_kN = computeExpBScale();
  refreshExpBSensors(false);

  function notify(reason = 'update') {
    for (const listener of listeners) {
      listener(state, reason);
    }
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function setActiveTab(tab) {
    if (tab !== 'expA' && tab !== 'expB') return;
    if (state.activeTab === tab) return;
    state.expA.autoRamp = false;
    state.expB.autoRamp = false;
    state.expA.autoLogEnabled = false;
    state.expB.autoLogEnabled = false;
    state.activeTab = tab;
    notify('tab');
  }

  function setCsvDelimiter(delimiter) {
    state.csvDelimiter = delimiter === ';' ? ';' : ',';
    notify('csv');
  }

  // --- Acciones Experimento A ---

  function resetExpASpecimen() {
    const eA = state.expA;
    eA.P_N = 0;
    eA.autoRamp = false;
    eA.autoLogEnabled = false;
    eA.autoLogAccumulator = 0;
    eA.loadScale_N = selectLoadScale(
      computeCriticalLoadRigidBars({ Kt: eA.Kt, L: eA.L }),
      EXP_A_SCALES_N,
    );
    eA.simState = createRigidBarsState(eA.theta0Deg);
    eA.elapsedTime = 0;
    eA.sampleAccumulator = 0;
    eA.timeSeries = [{ t: 0, thetaDeg: eA.theta0Deg }];
    eA.perturbationArrow = { dir: 0, ttl: 0 };
  }

  function setExpAParam(key, value) {
    const eA = state.expA;
    if (key === 'Kt') {
      eA.Kt = Math.max(50, Math.min(1000, Number(value)));
      resetExpASpecimen();
      notify('expA-param');
      return;
    }
    if (key === 'L') {
      eA.L = Math.max(0.3, Math.min(3.0, Number(value)));
      resetExpASpecimen();
      notify('expA-param');
      return;
    }
    if (key === 'theta0Deg') {
      eA.theta0Deg = Math.max(0, Math.min(3.0, Number(value)));
      resetExpASpecimen();
      notify('expA-param');
      return;
    }
    if (key === 'loadScale_N') {
      const nextScale = Number(value);
      if (EXP_A_SCALES_N.includes(nextScale)) {
        eA.loadScale_N = nextScale;
        eA.P_N = Math.min(eA.P_N, nextScale);
        notify('expA-load');
      }
      return;
    }
    if (key === 'P_N') {
      eA.P_N = Math.max(0, Math.min(eA.loadScale_N, Number(value)));
      notify('expA-load');
    }
  }

  function toggleExpARamp() {
    state.expA.autoRamp = !state.expA.autoRamp;
    notify('expA-ramp');
  }

  function unloadExpA() {
    state.expA.autoRamp = false;
    state.expA.P_N = 0;
    notify('expA-load');
  }

  function centerExpABar() {
    state.expA.simState = createRigidBarsState(state.expA.theta0Deg);
    state.expA.perturbationArrow = { dir: 0, ttl: 0 };
    notify('expA-sim');
  }

  function perturbExpA(direction = 1) {
    state.expA.simState = applyLateralPerturbation(state.expA.simState, direction, 1.6);
    state.expA.perturbationArrow = { dir: direction >= 0 ? 1 : -1, ttl: 0.45 };
    notify('expA-sim');
  }

  function setExpADragging(isDragging, thetaRad = null) {
    state.expA.isDragging = isDragging;
    if (thetaRad !== null) {
      state.expA.simState = {
        theta: clampTheta(thetaRad),
        omega: 0,
      };
    }
    notify('expA-sim');
  }

  function recordExpAMeasurement() {
    const eA = state.expA;
    const sensors = readRigidBarsSensors(eA.simState, { L: eA.L, P: eA.P_N });
    const entry = trialLog.addExpARecord({
      t_s: eA.elapsedTime,
      Kt_Nm_rad: eA.Kt,
      L_m: eA.L,
      theta0_deg: eA.theta0Deg,
      P_N: sensors.P_N,
      theta_deg: sensors.theta_deg,
      deltaCentral_mm: sensors.deltaCentral_mm,
    });
    notify('log');
    return entry;
  }

  function setExpAAutoLogInterval(intervalSeconds) {
    const val = Number(intervalSeconds);
    if (AUTO_LOG_INTERVALS_S.includes(val)) {
      state.expA.autoLogInterval_s = val;
      state.expA.autoLogAccumulator = 0;
      notify('expA-autolog');
    }
  }

  function toggleExpAAutoLog() {
    const eA = state.expA;
    if (!eA.autoLogEnabled) {
      if (trialLog.count('expA') >= MAX_AUTO_LOG_RECORDS) {
        notify('expA-autolog');
        return;
      }
      eA.autoLogEnabled = true;
      eA.autoLogAccumulator = 0;
      recordExpAMeasurement();
      notify('expA-autolog');
    } else {
      eA.autoLogEnabled = false;
      eA.autoLogAccumulator = 0;
      notify('expA-autolog');
    }
  }

  // --- Acciones Experimento B ---

  function resetExpBSpecimen() {
    const eB = state.expB;
    eB.P_kN = 0;
    eB.autoRamp = false;
    eB.autoLogEnabled = false;
    eB.autoLogAccumulator = 0;
    eB.elapsedTime = 0;
    eB.loadScale_kN = computeExpBScale();
    refreshExpBSensors(false);
    eB.daqTrace = [{ P_kN: 0, delta_mm: eB.sensors.deltaLateral_mm, dL_mm: eB.sensors.axialShortening_mm }];
    eB.recordedPoints = [];
  }

  function setExpBParam(key, value) {
    const eB = state.expB;
    if (key === 'materialId') {
      getMaterialById(value);
      eB.materialId = value;
      resetExpBSpecimen();
      notify('expB-param');
      return;
    }
    if (key === 'supportId') {
      getSupportById(value);
      eB.supportId = value;
      resetExpBSpecimen();
      notify('expB-param');
      return;
    }
    if (key === 'd_mm') {
      eB.d_mm = Math.max(10, Math.min(60, Number(value)));
      resetExpBSpecimen();
      notify('expB-param');
      return;
    }
    if (key === 'L_m') {
      eB.L_m = Math.max(0.3, Math.min(3.0, Number(value)));
      resetExpBSpecimen();
      notify('expB-param');
      return;
    }
    if (key === 'loadScale_kN') {
      const nextScale = Number(value);
      if (EXP_B_SCALES_KN.includes(nextScale)) {
        eB.loadScale_kN = nextScale;
        eB.P_kN = Math.min(eB.P_kN, nextScale);
        refreshExpBSensors(true);
        notify('expB-load');
      }
      return;
    }
    if (key === 'P_kN') {
      eB.P_kN = Math.max(0, Math.min(eB.loadScale_kN, Number(value)));
      refreshExpBSensors(true);
      notify('expB-load');
      return;
    }
    if (key === 'daqChannel') {
      if (value === 'P_delta' || value === 'P_dL') {
        eB.daqChannel = value;
        notify('expB-daq');
      }
    }
  }

  function toggleExpBRamp() {
    state.expB.autoRamp = !state.expB.autoRamp;
    notify('expB-ramp');
  }

  function unloadExpB() {
    state.expB.autoRamp = false;
    state.expB.autoLogEnabled = false;
    state.expB.autoLogAccumulator = 0;
    state.expB.elapsedTime = 0;
    state.expB.P_kN = 0;
    refreshExpBSensors(false);
    state.expB.daqTrace = [
      {
        P_kN: 0,
        delta_mm: state.expB.sensors.deltaLateral_mm,
        dL_mm: state.expB.sensors.axialShortening_mm,
      },
    ];
    state.expB.recordedPoints = [];
    notify('expB-load');
  }

  function recordExpBMeasurement() {
    const eB = state.expB;
    const material = getMaterialById(eB.materialId);
    const support = getSupportById(eB.supportId);
    const entry = trialLog.addExpBRecord({
      t_s: eB.elapsedTime,
      material: material.name,
      E_GPa: material.E_GPa,
      sigmaY_MPa: material.sigmaY_MPa,
      support: support.label,
      d_mm: eB.d_mm,
      L_m: eB.L_m,
      P_kN: eB.sensors.P_kN,
      deltaLateral_mm: eB.sensors.deltaLateral_mm,
      axialShortening_mm: eB.sensors.axialShortening_mm,
    });
    eB.recordedPoints.push({
      P_kN: eB.sensors.P_kN,
      delta_mm: eB.sensors.deltaLateral_mm,
      dL_mm: eB.sensors.axialShortening_mm,
    });
    notify('log');
    return entry;
  }

  function setExpBAutoLogInterval(intervalSeconds) {
    const val = Number(intervalSeconds);
    if (AUTO_LOG_INTERVALS_S.includes(val)) {
      state.expB.autoLogInterval_s = val;
      state.expB.autoLogAccumulator = 0;
      notify('expB-autolog');
    }
  }

  function toggleExpBAutoLog() {
    const eB = state.expB;
    if (!eB.autoLogEnabled) {
      if (trialLog.count('expB') >= MAX_AUTO_LOG_RECORDS) {
        notify('expB-autolog');
        return;
      }
      eB.autoLogEnabled = true;
      eB.autoLogAccumulator = 0;
      recordExpBMeasurement();
      notify('expB-autolog');
    } else {
      eB.autoLogEnabled = false;
      eB.autoLogAccumulator = 0;
      notify('expB-autolog');
    }
  }

  function removeLogRecord(experiment, id) {
    if (trialLog.removeRecord(experiment, id)) {
      notify('log');
    }
  }

  function clearLog(experiment) {
    trialLog.clear(experiment);
    if (experiment === 'expB') {
      state.expB.recordedPoints = [];
    }
    notify('log');
  }

  // --- Paso de simulación por frame (requestAnimationFrame) ---

  function tick(dtSeconds) {
    const dt = Math.min(Math.max(dtSeconds, 0), 0.05);

    if (state.activeTab === 'expA') {
      const eA = state.expA;
      let loadChanged = false;

      if (eA.autoRamp) {
        // Rampa gradual: recorre el rango completo de la celda en ~22 segundos
        const rate = eA.loadScale_N / 22;
        eA.P_N = Math.min(eA.loadScale_N, eA.P_N + rate * dt);
        loadChanged = true;
        if (eA.P_N >= eA.loadScale_N) {
          eA.autoRamp = false;
        }
      }

      if (!eA.isDragging) {
        eA.simState = stepRigidBars(eA.simState, dt, {
          Kt: eA.Kt,
          L: eA.L,
          P: eA.P_N,
          theta0Deg: eA.theta0Deg,
        });
      }

      if (eA.perturbationArrow.ttl > 0) {
        eA.perturbationArrow.ttl = Math.max(0, eA.perturbationArrow.ttl - dt);
      }

      eA.elapsedTime += dt;
      eA.sampleAccumulator += dt;
      if (eA.sampleAccumulator >= EXP_A_SAMPLE_INTERVAL) {
        eA.sampleAccumulator = 0;
        const sensors = readRigidBarsSensors(eA.simState, { L: eA.L, P: eA.P_N });
        eA.timeSeries.push({ t: eA.elapsedTime, thetaDeg: sensors.theta_deg });
        const cutoff = eA.elapsedTime - EXP_A_HISTORY_SECONDS;
        while (eA.timeSeries.length > 2 && eA.timeSeries[0].t < cutoff) {
          eA.timeSeries.shift();
        }
      }

      if (eA.autoLogEnabled) {
        eA.autoLogAccumulator += dt;
        while (eA.autoLogAccumulator >= eA.autoLogInterval_s - 1e-9) {
          eA.autoLogAccumulator -= eA.autoLogInterval_s;
          if (trialLog.count('expA') >= MAX_AUTO_LOG_RECORDS) {
            eA.autoLogEnabled = false;
            eA.autoLogAccumulator = 0;
            notify('expA-autolog');
            break;
          }
          recordExpAMeasurement();
        }
      }

      if (loadChanged) {
        notify('expA-tick-load');
      }
      return;
    }

    if (state.activeTab === 'expB') {
      const eB = state.expB;
      eB.elapsedTime += dt;

      if (eB.autoRamp) {
        const rate = eB.loadScale_kN / 22;
        eB.P_kN = Math.min(eB.loadScale_kN, eB.P_kN + rate * dt);
        refreshExpBSensors(true);
        if (eB.P_kN >= eB.loadScale_kN) {
          eB.autoRamp = false;
        }
        notify('expB-tick-load');
      }

      if (eB.autoLogEnabled) {
        eB.autoLogAccumulator += dt;
        while (eB.autoLogAccumulator >= eB.autoLogInterval_s - 1e-9) {
          eB.autoLogAccumulator -= eB.autoLogInterval_s;
          if (trialLog.count('expB') >= MAX_AUTO_LOG_RECORDS) {
            eB.autoLogEnabled = false;
            eB.autoLogAccumulator = 0;
            notify('expB-autolog');
            break;
          }
          recordExpBMeasurement();
        }
      }
    }
  }

  return {
    state,
    trialLog,
    subscribe,
    setActiveTab,
    setCsvDelimiter,
    setExpAParam,
    toggleExpARamp,
    unloadExpA,
    centerExpABar,
    perturbExpA,
    setExpADragging,
    recordExpAMeasurement,
    setExpAAutoLogInterval,
    toggleExpAAutoLog,
    setExpBParam,
    toggleExpBRamp,
    unloadExpB,
    recordExpBMeasurement,
    setExpBAutoLogInterval,
    toggleExpBAutoLog,
    removeLogRecord,
    clearLog,
    tick,
  };
}
