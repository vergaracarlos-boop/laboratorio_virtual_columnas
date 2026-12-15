import { EXP_A_SCALES_N, formatScaleLabel } from '../physics/loadScale.js';
import { readRigidBarsSensors } from '../physics/rigidBarsModel.js';
import { AUTO_LOG_INTERVALS_S, AUTO_STOP_WINDOWS_S } from '../state/store.js';

/**
 * Panel de control e instrumentación cruda del Experimento A.
 * No muestra Pcr ni diagnósticos de estabilidad resueltos.
 */
export function createControlsExpA(container, store) {
  container.innerHTML = `
    <div class="control-section">
      <h3 class="section-label">Montaje del mecanismo</h3>

      <div class="field-group">
        <div class="field-row">
          <label for="expA-kt">Resorte torsional Kt</label>
          <span id="expA-kt-val" class="field-value">200 N·m/rad</span>
        </div>
        <input id="expA-kt" type="range" min="50" max="1000" step="10" value="200" />
      </div>

      <div class="field-group">
        <div class="field-row">
          <label for="expA-L">Longitud total L (2 barras de L/2)</label>
          <span id="expA-L-val" class="field-value">1.20 m</span>
        </div>
        <input id="expA-L" type="range" min="0.30" max="3.00" step="0.05" value="1.20" />
      </div>

      <div class="field-group">
        <div class="field-row">
          <label for="expA-theta0">Desalineación inicial θ₀</label>
          <span id="expA-theta0-val" class="field-value">0.0°</span>
        </div>
        <input id="expA-theta0" type="range" min="0" max="3.0" step="0.1" value="0" />
      </div>
    </div>

    <div class="control-section">
      <h3 class="section-label">Prensa de carga axial</h3>

      <div class="field-group">
        <div class="field-row">
          <label for="expA-scale">Rango celda de carga</label>
        </div>
        <select id="expA-scale" class="field-select"></select>
      </div>

      <div class="field-group">
        <div class="field-row">
          <label for="expA-P">Carga axial aplicada P</label>
          <span id="expA-P-val" class="field-value">0.0 N</span>
        </div>
        <div class="fine-controls">
          <button type="button" id="expA-P-minus" class="btn btn-sm" title="Disminuir P">−ΔP</button>
          <input id="expA-P" type="range" min="0" max="1000" step="1" value="0" />
          <button type="button" id="expA-P-plus" class="btn btn-sm" title="Aumentar P">+ΔP</button>
        </div>
      </div>

      <div class="btn-row">
        <button type="button" id="expA-ramp" class="btn btn-primary">Subir carga gradualmente</button>
        <button type="button" id="expA-unload" class="btn">Descargar a 0</button>
      </div>

      <div class="auto-capture-box">
        <label class="autostop-check-row">
          <input id="expA-autostop-enabled" type="checkbox" checked />
          <span>Paro automático por falla</span>
        </label>
        <div class="auto-capture-row">
          <label for="expA-autostop-win" class="auto-capture-label">Lapso sin aumento de carga:</label>
          <select id="expA-autostop-win" class="auto-capture-select"></select>
        </div>
        <p class="autostop-desc">Detiene el ensayo si la carga no sube y continúa deformándose o llega al tope.</p>
      </div>
    </div>

    <div class="control-section">
      <h3 class="section-label">Perturbación lateral de la barra</h3>
      <div class="btn-row">
        <button type="button" id="expA-perturb-left" class="btn btn-perturb">← Perturbar</button>
        <button type="button" id="expA-perturb-right" class="btn btn-perturb">Perturbar →</button>
        <button type="button" id="expA-center" class="btn">Centrar</button>
      </div>
      <p class="panel-hint">También puedes arrastrar directamente la rótula central amarilla en el banco.</p>
    </div>

    <div class="control-section">
      <h3 class="section-label">Lectura de sensores (SI)</h3>
      <div class="instrument-grid">
        <div class="instrument-card">
          <span class="instrument-label">Carga P</span>
          <span class="instrument-value"><span id="expA-read-P">0.0</span> <span class="instrument-unit">N</span></span>
        </div>
        <div class="instrument-card">
          <span class="instrument-label">Ángulo θ</span>
          <span class="instrument-value"><span id="expA-read-theta">0.0</span> <span class="instrument-unit">°</span></span>
        </div>
        <div class="instrument-card">
          <span class="instrument-label">Desplaz. δ</span>
          <span class="instrument-value"><span id="expA-read-delta">0.0</span> <span class="instrument-unit">mm</span></span>
        </div>
      </div>
      <button type="button" id="expA-record" class="btn btn-record">Registrar medición</button>
      <div class="auto-capture-box">
        <div class="auto-capture-row">
          <label for="expA-autolog-dt" class="auto-capture-label">Cada Δt:</label>
          <select id="expA-autolog-dt" class="auto-capture-select"></select>
          <button type="button" id="expA-autolog-toggle" class="btn btn-autolog">Captura automática</button>
        </div>
      </div>
      <div id="expA-record-feedback" class="record-feedback" aria-live="polite"></div>
    </div>
  `;

  const el = {
    kt: container.querySelector('#expA-kt'),
    ktVal: container.querySelector('#expA-kt-val'),
    L: container.querySelector('#expA-L'),
    LVal: container.querySelector('#expA-L-val'),
    theta0: container.querySelector('#expA-theta0'),
    theta0Val: container.querySelector('#expA-theta0-val'),
    scale: container.querySelector('#expA-scale'),
    P: container.querySelector('#expA-P'),
    PVal: container.querySelector('#expA-P-val'),
    PMinus: container.querySelector('#expA-P-minus'),
    PPlus: container.querySelector('#expA-P-plus'),
    ramp: container.querySelector('#expA-ramp'),
    unload: container.querySelector('#expA-unload'),
    autoStopEnabled: container.querySelector('#expA-autostop-enabled'),
    autoStopWin: container.querySelector('#expA-autostop-win'),
    perturbLeft: container.querySelector('#expA-perturb-left'),
    perturbRight: container.querySelector('#expA-perturb-right'),
    center: container.querySelector('#expA-center'),
    readP: container.querySelector('#expA-read-P'),
    readTheta: container.querySelector('#expA-read-theta'),
    readDelta: container.querySelector('#expA-read-delta'),
    record: container.querySelector('#expA-record'),
    autoLogDt: container.querySelector('#expA-autolog-dt'),
    autoLogToggle: container.querySelector('#expA-autolog-toggle'),
    feedback: container.querySelector('#expA-record-feedback'),
  };

  for (const scale of EXP_A_SCALES_N) {
    const opt = document.createElement('option');
    opt.value = String(scale);
    opt.textContent = formatScaleLabel(scale, 'N');
    el.scale.appendChild(opt);
  }

  for (const dtVal of AUTO_LOG_INTERVALS_S) {
    const opt = document.createElement('option');
    opt.value = String(dtVal);
    opt.textContent = `${dtVal.toFixed(1)} s`;
    el.autoLogDt.appendChild(opt);
  }

  for (const wVal of AUTO_STOP_WINDOWS_S) {
    const opt = document.createElement('option');
    opt.value = String(wVal);
    opt.textContent = `${wVal.toFixed(1)} s`;
    el.autoStopWin.appendChild(opt);
  }

  let feedbackTimer = null;

  el.kt.addEventListener('input', () => store.setExpAParam('Kt', Number(el.kt.value)));
  el.L.addEventListener('input', () => store.setExpAParam('L', Number(el.L.value)));
  el.theta0.addEventListener('input', () => store.setExpAParam('theta0Deg', Number(el.theta0.value)));
  el.scale.addEventListener('change', () => store.setExpAParam('loadScale_N', Number(el.scale.value)));
  el.P.addEventListener('input', () => {
    if (store.state.expA.autoRamp) store.toggleExpARamp();
    store.setExpAParam('P_N', Number(el.P.value));
  });

  el.PMinus.addEventListener('click', () => {
    const eA = store.state.expA;
    const step = Math.max(0.5, eA.loadScale_N * 0.005);
    store.setExpAParam('P_N', eA.P_N - step);
  });

  el.PPlus.addEventListener('click', () => {
    const eA = store.state.expA;
    const step = Math.max(0.5, eA.loadScale_N * 0.005);
    store.setExpAParam('P_N', eA.P_N + step);
  });

  el.ramp.addEventListener('click', () => store.toggleExpARamp());
  el.unload.addEventListener('click', () => store.unloadExpA());
  el.autoStopEnabled.addEventListener('change', () => {
    store.setExpAParam('autoStopEnabled', el.autoStopEnabled.checked);
  });
  el.autoStopWin.addEventListener('change', () => {
    store.setExpAParam('autoStopWindow_s', Number(el.autoStopWin.value));
  });
  el.perturbLeft.addEventListener('click', () => store.perturbExpA(-1));
  el.perturbRight.addEventListener('click', () => store.perturbExpA(1));
  el.center.addEventListener('click', () => store.centerExpABar());

  el.record.addEventListener('click', () => {
    store.recordExpAMeasurement();
    const total = store.trialLog.count('expA');
    el.feedback.textContent = `Medición #${total} guardada en la tabla.`;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      if (!store.state.expA.autoLogEnabled) {
        el.feedback.textContent = '';
      }
    }, 2200);
  });

  el.autoLogDt.addEventListener('change', () => {
    store.setExpAAutoLogInterval(Number(el.autoLogDt.value));
  });

  el.autoLogToggle.addEventListener('click', () => {
    store.toggleExpAAutoLog();
  });

  function syncControls() {
    const eA = store.state.expA;
    el.kt.value = String(eA.Kt);
    el.ktVal.textContent = `${eA.Kt} N·m/rad`;

    el.L.value = eA.L.toFixed(2);
    el.LVal.textContent = `${eA.L.toFixed(2)} m`;

    el.theta0.value = eA.theta0Deg.toFixed(1);
    el.theta0Val.textContent = `${eA.theta0Deg.toFixed(1)}°`;

    el.scale.value = String(eA.loadScale_N);
    el.P.max = String(eA.loadScale_N);
    el.P.step = String(Math.max(0.5, eA.loadScale_N / 400));
    el.P.value = String(eA.P_N);
    el.PVal.textContent = `${eA.P_N.toFixed(1)} N`;

    el.ramp.textContent = eA.autoRamp ? 'Pausar rampa' : 'Subir carga gradualmente';
    el.ramp.classList.toggle('btn-ramp-active', eA.autoRamp);
    el.ramp.classList.toggle('btn-primary', !eA.autoRamp);

    el.autoStopEnabled.checked = eA.autoStopEnabled;
    el.autoStopWin.value = String(eA.autoStopWindow_s);
    el.autoStopWin.disabled = !eA.autoStopEnabled;

    el.autoLogDt.value = String(eA.autoLogInterval_s);
    el.autoLogToggle.textContent = eA.autoLogEnabled
      ? '● Detener captura'
      : 'Captura automática';
    el.autoLogToggle.classList.toggle('btn-autolog-active', eA.autoLogEnabled);

    if (eA.autoLogEnabled) {
      el.feedback.textContent = `Capturando cada ${eA.autoLogInterval_s.toFixed(1)} s · ${store.trialLog.count('expA')} registros`;
    } else if (el.feedback.textContent.startsWith('Capturando cada')) {
      el.feedback.textContent = '';
    }
  }

  function syncSensors() {
    const eA = store.state.expA;
    const sensors = readRigidBarsSensors(eA.simState, { L: eA.L, P: eA.P_N });
    el.readP.textContent = sensors.P_N.toFixed(1);
    el.readTheta.textContent = sensors.theta_deg.toFixed(1);
    el.readDelta.textContent = sensors.deltaCentral_mm.toFixed(1);
  }

  syncControls();
  syncSensors();

  return { syncControls, syncSensors };
}
