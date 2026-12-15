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
  readRigidBarsSensors,
  stepRigidBars,
} from '../physics/rigidBarsModel.js';
import {
  applySensorReadoutNoise,
  createMulberry32,
  evaluateColumnTheory,
  generateSeedId,
  hashSeedId,
  sampleSpecimenImperfections,
  simulateColumnSensors,
} from '../physics/columnBuckling.js';
import { createTrialLog } from './trialLog.js';

const EXP_A_HISTORY_SECONDS = 15;
const EXP_A_SAMPLE_INTERVAL = 0.025; // 40 Hz en el registrador θ(t)
export const AUTO_LOG_INTERVALS_S = Object.freeze([0.2, 0.5, 1.0, 2.0]);
export const AUTO_STOP_WINDOWS_S = Object.freeze([0.5, 1.0, 1.5, 2.0, 3.0]);
export const MAX_AUTO_LOG_RECORDS = 500;

function findSampleAtOrBefore(history, targetTime) {
  if (history.length === 0 || history[0].t > targetTime) {
    return null;
  }
  let candidate = history[0];
  for (let i = 1; i < history.length; i += 1) {
    if (history[i].t <= targetTime) {
      candidate = history[i];
    } else {
      break;
    }
  }
  return candidate;
}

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
    autoStopEnabled: true,
    autoStopWindow_s: 1.5,
    autoStopTriggered: false,
    autoStopReason: '',
    stopMonitorHistory: [],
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
    pressCommand_kN: 0,
    P_kN: 0,
    loadScale_kN: 100,
    autoRamp: false,
    autoLogEnabled: false,
    autoLogInterval_s: 0.5,
    autoLogAccumulator: 0,
    autoStopEnabled: true,
    autoStopWindow_s: 1.5,
    autoStopTriggered: false,
    autoStopReason: '',
    stopMonitorHistory: [],
    elapsedTime: 0,
    daqChannel: 'P_delta', // 'P_delta' | 'P_dL'
    specimen: null, // Probeta oculta en segundo plano ({ seedId, delta0_mm, sigmaY_MPa })
    sensorsTrue: {
      P_kN: 0,
      deltaLateral_mm: 0,
      axialShortening_mm: 0,
      visualDeflectionRatio: 0,
      bulgeRatio: 0,
      hasFailed: false,
      isYieldingVisual: false,
      failureRegime: null,
      failureDetail: null,
    },
    sensors: {
      P_kN: 0,
      deltaLateral_mm: 0,
      axialShortening_mm: 0,
      visualDeflectionRatio: 0,
      bulgeRatio: 0,
      hasFailed: false,
      isYieldingVisual: false,
      failureRegime: null,
      failureDetail: null,
    },
    daqTrace: [{ P_kN: 0, delta_mm: 0, dL_mm: 0 }],
    recordedPoints: [],
  };

  let expBSensorNoiseRng = createMulberry32(0x9e3779b9);

  const state = {
    activeTab: 'expA', // 'expA' | 'expB'
    labRunning: false, // Inicia en espera para que el tiempo no avance hasta activar el banco
    csvDelimiter: ',',
    expA: initialExpA,
    expB: initialExpB,
  };

  function mintHiddenExpBSpecimen(explicitSeedId = null) {
    const material = getMaterialById(state.expB.materialId);
    const seedId = explicitSeedId ?? generateSeedId();
    state.expB.specimen = sampleSpecimenImperfections({
      seedId,
      L_m: state.expB.L_m,
      sigmaY_MPa: material.sigmaY_MPa,
    });
    // Flujo de ruido de sensores independiente de las propiedades físicas de la probeta
    expBSensorNoiseRng = createMulberry32((hashSeedId(seedId) ^ 0x51f15e5) >>> 0);
  }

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
    if (!state.expB.specimen) {
      mintHiddenExpBSpecimen();
    }
    const sensorsTrue = simulateColumnSensors(
      {
        E_GPa: material.E_GPa,
        sigmaY_MPa: material.sigmaY_MPa,
        d_mm: state.expB.d_mm,
        L_m: state.expB.L_m,
        K: support.K,
      },
      state.expB.pressCommand_kN,
      state.expB.specimen,
    );
    const sensorsReadout = applySensorReadoutNoise(sensorsTrue, {
      loadScale_kN: state.expB.loadScale_kN,
      rng: expBSensorNoiseRng,
    });
    state.expB.sensorsTrue = sensorsTrue;
    state.expB.sensors = sensorsReadout;
    state.expB.P_kN = sensorsReadout.P_kN;

    if (appendTrace) {
      const trace = state.expB.daqTrace;
      const last = trace[trace.length - 1];
      const movedEnough =
        !last ||
        Math.abs(last.P_kN - sensorsReadout.P_kN) >= state.expB.loadScale_kN * 0.002 ||
        Math.abs(last.delta_mm - sensorsReadout.deltaLateral_mm) >= 0.08 ||
        Math.abs(last.dL_mm - sensorsReadout.axialShortening_mm) >= 0.01;
      if (movedEnough) {
        trace.push({
          P_kN: sensorsReadout.P_kN,
          delta_mm: sensorsReadout.deltaLateral_mm,
          dL_mm: sensorsReadout.axialShortening_mm,
        });
        if (trace.length > 600) {
          trace.shift();
        }
      }
    }
  }

  // Inicializar probeta oculta, escala y sensores Exp. B
  mintHiddenExpBSpecimen();
  state.expB.loadScale_kN = computeExpBScale();
  refreshExpBSensors(false);
  state.expB.daqTrace = [
    {
      P_kN: state.expB.sensors.P_kN,
      delta_mm: state.expB.sensors.deltaLateral_mm,
      dL_mm: state.expB.sensors.axialShortening_mm,
    },
  ];

  function notify(reason = 'update') {
    for (const listener of listeners) {
      listener(state, reason);
    }
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function clearAutoStopStatus(exp) {
    const target = exp === 'expA' ? state.expA : state.expB;
    target.autoStopTriggered = false;
    target.autoStopReason = '';
    target.stopMonitorHistory = [];
  }

  function setLabRunning(running) {
    const next = Boolean(running);
    if (state.labRunning === next) return;
    state.labRunning = next;
    if (!next) {
      state.expA.autoRamp = false;
      state.expB.autoRamp = false;
      state.expA.autoLogEnabled = false;
      state.expB.autoLogEnabled = false;
    } else {
      clearAutoStopStatus(state.activeTab);
    }
    notify('power');
  }

  function toggleLabRunning() {
    setLabRunning(!state.labRunning);
  }

  function setActiveTab(tab) {
    if (tab !== 'expA' && tab !== 'expB') return;
    if (state.activeTab === tab) return;
    state.labRunning = false;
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
    clearAutoStopStatus('expA');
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
      if (eA.autoStopTriggered) clearAutoStopStatus('expA');
      notify('expA-load');
      return;
    }
    if (key === 'autoStopEnabled') {
      eA.autoStopEnabled = Boolean(value);
      clearAutoStopStatus('expA');
      notify('expA-autostop');
      return;
    }
    if (key === 'autoStopWindow_s') {
      const w = Number(value);
      if (AUTO_STOP_WINDOWS_S.includes(w)) {
        eA.autoStopWindow_s = w;
        clearAutoStopStatus('expA');
        notify('expA-autostop');
      }
    }
  }

  function toggleExpARamp() {
    const next = !state.expA.autoRamp;
    state.expA.autoRamp = next;
    if (next) {
      clearAutoStopStatus('expA');
      state.labRunning = true;
    }
    notify('expA-ramp');
  }

  function unloadExpA() {
    state.expA.autoRamp = false;
    state.expA.autoLogEnabled = false;
    state.expA.autoLogAccumulator = 0;
    state.expA.P_N = 0;
    state.expA.elapsedTime = 0;
    state.expA.sampleAccumulator = 0;
    state.expA.simState = createRigidBarsState(state.expA.theta0Deg);
    state.expA.timeSeries = [{ t: 0, thetaDeg: state.expA.theta0Deg }];
    clearAutoStopStatus('expA');
    notify('expA-load');
  }

  function centerExpABar() {
    state.expA.simState = createRigidBarsState(state.expA.theta0Deg);
    state.expA.perturbationArrow = { dir: 0, ttl: 0 };
    clearAutoStopStatus('expA');
    notify('expA-sim');
  }

  function perturbExpA(direction = 1) {
    if (state.expA.autoStopTriggered) {
      clearAutoStopStatus('expA');
    }
    state.labRunning = true;
    state.expA.simState = applyLateralPerturbation(state.expA.simState, direction, 1.6);
    state.expA.perturbationArrow = { dir: direction >= 0 ? 1 : -1, ttl: 0.45 };
    notify('expA-sim');
  }

  function setExpADragging(isDragging, thetaRad = null) {
    state.expA.isDragging = isDragging;
    if (isDragging && state.expA.autoStopTriggered) {
      clearAutoStopStatus('expA');
    }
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
      state.labRunning = true;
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
    eB.pressCommand_kN = 0;
    eB.P_kN = 0;
    eB.autoRamp = false;
    eB.autoLogEnabled = false;
    eB.autoLogAccumulator = 0;
    eB.elapsedTime = 0;
    clearAutoStopStatus('expB');
    mintHiddenExpBSpecimen();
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
        eB.pressCommand_kN = Math.min(eB.pressCommand_kN, nextScale);
        refreshExpBSensors(true);
        notify('expB-load');
      }
      return;
    }
    if (key === 'P_kN') {
      eB.pressCommand_kN = Math.max(0, Math.min(eB.loadScale_kN, Number(value)));
      if (eB.autoStopTriggered) clearAutoStopStatus('expB');
      refreshExpBSensors(true);
      notify('expB-load');
      return;
    }
    if (key === 'daqChannel') {
      if (value === 'P_delta' || value === 'P_dL') {
        eB.daqChannel = value;
        notify('expB-daq');
      }
      return;
    }
    if (key === 'autoStopEnabled') {
      eB.autoStopEnabled = Boolean(value);
      clearAutoStopStatus('expB');
      notify('expB-autostop');
      return;
    }
    if (key === 'autoStopWindow_s') {
      const w = Number(value);
      if (AUTO_STOP_WINDOWS_S.includes(w)) {
        eB.autoStopWindow_s = w;
        clearAutoStopStatus('expB');
        notify('expB-autostop');
      }
    }
  }

  function toggleExpBRamp() {
    const next = !state.expB.autoRamp;
    state.expB.autoRamp = next;
    if (next) {
      clearAutoStopStatus('expB');
      state.labRunning = true;
    }
    notify('expB-ramp');
  }

  function unloadExpB() {
    const hadLoadedSpecimen = state.expB.pressCommand_kN > 0 || state.expB.autoStopTriggered;
    state.expB.autoRamp = false;
    state.expB.autoLogEnabled = false;
    state.expB.autoLogAccumulator = 0;
    state.expB.elapsedTime = 0;
    state.expB.pressCommand_kN = 0;
    state.expB.P_kN = 0;
    clearAutoStopStatus('expB');
    if (hadLoadedSpecimen) {
      // Al reiniciar tras ensayar, se monta una nueva probeta en segundo plano
      mintHiddenExpBSpecimen();
    }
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
    const regimeLabel =
      eB.sensorsTrue && eB.sensorsTrue.hasFailed && eB.sensorsTrue.failureRegime
        ? eB.sensorsTrue.failureRegime
        : 'Sin falla';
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
      regime: regimeLabel,
      seed_id: eB.specimen ? eB.specimen.seedId : '',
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
      state.labRunning = true;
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

  // --- Monitor de detención automática por falla (basado únicamente en sensores) ---

  function evaluateExpAAutoStop(sensors) {
    const eA = state.expA;
    if (!eA.autoStopEnabled || eA.autoStopTriggered || eA.isDragging) return;

    const nowSample = {
      t: eA.elapsedTime,
      P_N: eA.P_N,
      thetaDeg: sensors.theta_deg,
      delta_mm: sensors.deltaCentral_mm,
    };
    eA.stopMonitorHistory.push(nowSample);
    const keepAfter = eA.elapsedTime - (eA.autoStopWindow_s + 1.0);
    while (eA.stopMonitorHistory.length > 2 && eA.stopMonitorHistory[0].t < keepAfter) {
      eA.stopMonitorHistory.shift();
    }

    // Condición 1: la barra alcanzó el tope mecánico de colapso
    if (Math.abs(sensors.theta_deg) >= 54.5) {
      eA.autoRamp = false;
      eA.autoLogEnabled = false;
      eA.autoStopTriggered = true;
      eA.autoStopReason = 'Paro automático: la barra alcanzó el tope mecánico de colapso.';
      state.labRunning = false;
      notify('expA-autostop');
      return;
    }

    // Condición 2: durante el lapso elegido la carga casi no aumentó pero siguió deformándose
    const oldSample = findSampleAtOrBefore(eA.stopMonitorHistory, eA.elapsedTime - eA.autoStopWindow_s);
    if (!oldSample) return;

    const dPFrac = Math.abs(nowSample.P_N - oldSample.P_N) / Math.max(1, eA.loadScale_N);
    const dAbsTheta = Math.abs(nowSample.thetaDeg) - Math.abs(oldSample.thetaDeg);

    if (dPFrac <= 0.05 && dAbsTheta >= 8 && Math.abs(nowSample.thetaDeg) >= 15) {
      eA.autoRamp = false;
      eA.autoLogEnabled = false;
      eA.autoStopTriggered = true;
      eA.autoStopReason = `Paro automático: deformación continua sin aumento de carga en ${eA.autoStopWindow_s.toFixed(1)} s.`;
      state.labRunning = false;
      notify('expA-autostop');
    }
  }

  function evaluateExpBAutoStop() {
    const eB = state.expB;
    if (!eB.autoStopEnabled || eB.autoStopTriggered) return;

    const nowSample = {
      t: eB.elapsedTime,
      P_kN: eB.sensors.P_kN,
      delta_mm: eB.sensors.deltaLateral_mm,
      dL_mm: eB.sensors.axialShortening_mm,
    };
    eB.stopMonitorHistory.push(nowSample);
    const keepAfter = eB.elapsedTime - (eB.autoStopWindow_s + 1.0);
    while (eB.stopMonitorHistory.length > 2 && eB.stopMonitorHistory[0].t < keepAfter) {
      eB.stopMonitorHistory.shift();
    }

    if (nowSample.P_kN <= eB.loadScale_kN * 0.005) return;

    const oldSample = findSampleAtOrBefore(eB.stopMonitorHistory, eB.elapsedTime - eB.autoStopWindow_s);
    if (!oldSample) return;

    const dPFrac = (nowSample.P_kN - oldSample.P_kN) / Math.max(1e-6, eB.loadScale_kN);
    const dDelta = nowSample.delta_mm - oldSample.delta_mm;
    const dAxial = nowSample.dL_mm - oldSample.dL_mm;

    if (dPFrac <= 0.008 && (dDelta >= 1.5 || dAxial >= 0.08)) {
      eB.autoRamp = false;
      eB.autoLogEnabled = false;
      eB.autoStopTriggered = true;
      eB.autoStopReason = `Paro automático: durante ${eB.autoStopWindow_s.toFixed(1)} s la carga no aumentó y continuó la deformación.`;
      state.labRunning = false;
      notify('expB-autostop');
    }
  }

  // --- Paso de simulación por frame (requestAnimationFrame) ---

  function tick(dtSeconds) {
    if (!state.labRunning) {
      return;
    }

    const dt = Math.min(Math.max(dtSeconds, 0), 0.05);

    if (state.activeTab === 'expA') {
      const eA = state.expA;
      let loadChanged = false;

      if (eA.autoRamp) {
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
      const sensors = readRigidBarsSensors(eA.simState, { L: eA.L, P: eA.P_N });

      eA.sampleAccumulator += dt;
      if (eA.sampleAccumulator >= EXP_A_SAMPLE_INTERVAL) {
        eA.sampleAccumulator = 0;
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

      evaluateExpAAutoStop(sensors);

      if (loadChanged && !eA.autoStopTriggered) {
        notify('expA-tick-load');
      }
      return;
    }

    if (state.activeTab === 'expB') {
      const eB = state.expB;
      eB.elapsedTime += dt;

      if (eB.autoRamp) {
        const rate = eB.loadScale_kN / 22;
        eB.pressCommand_kN = Math.min(eB.loadScale_kN, eB.pressCommand_kN + rate * dt);
        refreshExpBSensors(true);
        if (eB.pressCommand_kN >= eB.loadScale_kN) {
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

      evaluateExpBAutoStop();
    }
  }

  return {
    state,
    trialLog,
    subscribe,
    setLabRunning,
    toggleLabRunning,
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
