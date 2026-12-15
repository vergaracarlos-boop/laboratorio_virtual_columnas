import { MATERIALS, getMaterialById } from '../data/materials.js';
import { SUPPORTS } from '../data/supports.js';
import { EXP_B_SCALES_KN, formatScaleLabel } from '../physics/loadScale.js';
import { AUTO_LOG_INTERVALS_S, AUTO_STOP_WINDOWS_S } from '../state/store.js';

/**
 * Panel de control e instrumentación cruda del Experimento B.
 * Muestra únicamente ficha nominal de probeta (E, σY), dimensiones (d, L),
 * mordazas físicas y lecturas crudas de sensores (P, δ, ΔL).
 * Nunca expone K, Le, λe, Cc, Pcr ni σcr.
 */
export function createControlsExpB(container, store) {
  container.innerHTML = `
    <div class="control-section">
      <h3 class="section-label">Probeta y mordazas montadas</h3>

      <div class="field-group">
        <div class="field-row">
          <label for="expB-material">Material de la probeta</label>
        </div>
        <select id="expB-material" class="field-select"></select>
        <div class="spec-sheet" aria-label="Ficha nominal del fabricante">
          <div class="spec-item">
            <span>Módulo E (nominal)</span>
            <strong id="expB-spec-E">200 GPa</strong>
          </div>
          <div class="spec-item">
            <span>Fluencia σY (nominal)</span>
            <strong id="expB-spec-sy">250 MPa</strong>
          </div>
        </div>
      </div>

      <div class="field-group">
        <div class="field-row">
          <label for="expB-support">Condición de apoyo (mordazas)</label>
        </div>
        <select id="expB-support" class="field-select"></select>
      </div>

      <div class="field-group">
        <div class="field-row">
          <label for="expB-d">Diámetro d (sección circular maciza)</label>
          <span id="expB-d-val" class="field-value">24 mm</span>
        </div>
        <input id="expB-d" type="range" min="10" max="60" step="1" value="24" />
      </div>

      <div class="field-group">
        <div class="field-row">
          <label for="expB-L">Longitud de probeta L</label>
          <span id="expB-L-val" class="field-value">1.50 m</span>
        </div>
        <input id="expB-L" type="range" min="0.30" max="3.00" step="0.05" value="1.50" />
      </div>
    </div>

    <div class="control-section">
      <h3 class="section-label">Prensa universal de compresión</h3>

      <div class="field-group">
        <div class="field-row">
          <label for="expB-scale">Rango celda de carga</label>
        </div>
        <select id="expB-scale" class="field-select"></select>
      </div>

      <div class="field-group">
        <div class="field-row">
          <label for="expB-P">Carga axial aplicada P</label>
          <span id="expB-P-val" class="field-value">0.00 kN</span>
        </div>
        <div class="fine-controls">
          <button type="button" id="expB-P-minus" class="btn btn-sm" title="Disminuir P">−ΔP</button>
          <input id="expB-P" type="range" min="0" max="100" step="0.1" value="0" />
          <button type="button" id="expB-P-plus" class="btn btn-sm" title="Aumentar P">+ΔP</button>
        </div>
      </div>

      <div class="btn-row">
        <button type="button" id="expB-ramp" class="btn btn-primary">Subir carga gradualmente</button>
        <button type="button" id="expB-unload" class="btn">Descargar a 0</button>
      </div>

      <div class="auto-capture-box">
        <label class="autostop-check-row">
          <input id="expB-autostop-enabled" type="checkbox" checked />
          <span>Paro automático por falla</span>
        </label>
        <div class="auto-capture-row">
          <label for="expB-autostop-win" class="auto-capture-label">Lapso sin aumento de carga:</label>
          <select id="expB-autostop-win" class="auto-capture-select"></select>
        </div>
        <p class="autostop-desc">Detiene la prensa si en este lapso la carga no aumenta y la probeta sigue deformándose.</p>
      </div>
    </div>

    <div class="control-section">
      <h3 class="section-label">Lectura de sensores (SI)</h3>
      <div id="expB-status-card" class="status-card status-idle" role="status" aria-live="polite">
        <span id="expB-status-title" class="status-title">En espera (sin carga)</span>
        <span id="expB-status-detail" class="status-detail">Sube la carga P gradualmente para observar el comportamiento de la probeta.</span>
      </div>
      <div class="instrument-grid">
        <div class="instrument-card">
          <span class="instrument-label">Carga P</span>
          <span class="instrument-value"><span id="expB-read-P">0.00</span> <span class="instrument-unit">kN</span></span>
        </div>
        <div class="instrument-card">
          <span class="instrument-label">LVDT δ</span>
          <span class="instrument-value"><span id="expB-read-delta">0.00</span> <span class="instrument-unit">mm</span></span>
        </div>
        <div class="instrument-card">
          <span class="instrument-label">Acort. ΔL</span>
          <span class="instrument-value"><span id="expB-read-dL">0.000</span> <span class="instrument-unit">mm</span></span>
        </div>
      </div>
      <button type="button" id="expB-record" class="btn btn-record">Registrar medición</button>
      <div class="auto-capture-box">
        <div class="auto-capture-row">
          <label for="expB-autolog-dt" class="auto-capture-label">Cada Δt:</label>
          <select id="expB-autolog-dt" class="auto-capture-select"></select>
          <button type="button" id="expB-autolog-toggle" class="btn btn-autolog">Captura automática</button>
        </div>
      </div>
      <div id="expB-record-feedback" class="record-feedback" aria-live="polite"></div>
    </div>
  `;

  const el = {
    material: container.querySelector('#expB-material'),
    specE: container.querySelector('#expB-spec-E'),
    specSy: container.querySelector('#expB-spec-sy'),
    support: container.querySelector('#expB-support'),
    d: container.querySelector('#expB-d'),
    dVal: container.querySelector('#expB-d-val'),
    L: container.querySelector('#expB-L'),
    LVal: container.querySelector('#expB-L-val'),
    scale: container.querySelector('#expB-scale'),
    P: container.querySelector('#expB-P'),
    PVal: container.querySelector('#expB-P-val'),
    PMinus: container.querySelector('#expB-P-minus'),
    PPlus: container.querySelector('#expB-P-plus'),
    ramp: container.querySelector('#expB-ramp'),
    unload: container.querySelector('#expB-unload'),
    autoStopEnabled: container.querySelector('#expB-autostop-enabled'),
    autoStopWin: container.querySelector('#expB-autostop-win'),
    statusCard: container.querySelector('#expB-status-card'),
    statusTitle: container.querySelector('#expB-status-title'),
    statusDetail: container.querySelector('#expB-status-detail'),
    readP: container.querySelector('#expB-read-P'),
    readDelta: container.querySelector('#expB-read-delta'),
    readDL: container.querySelector('#expB-read-dL'),
    record: container.querySelector('#expB-record'),
    autoLogDt: container.querySelector('#expB-autolog-dt'),
    autoLogToggle: container.querySelector('#expB-autolog-toggle'),
    feedback: container.querySelector('#expB-record-feedback'),
  };

  for (const mat of MATERIALS) {
    const opt = document.createElement('option');
    opt.value = mat.id;
    opt.textContent = mat.name;
    el.material.appendChild(opt);
  }

  for (const sup of SUPPORTS) {
    const opt = document.createElement('option');
    opt.value = sup.id;
    opt.textContent = sup.label;
    el.support.appendChild(opt);
  }

  for (const scale of EXP_B_SCALES_KN) {
    const opt = document.createElement('option');
    opt.value = String(scale);
    opt.textContent = formatScaleLabel(scale, 'kN');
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

  el.material.addEventListener('change', () => store.setExpBParam('materialId', el.material.value));
  el.support.addEventListener('change', () => store.setExpBParam('supportId', el.support.value));
  el.d.addEventListener('input', () => store.setExpBParam('d_mm', Number(el.d.value)));
  el.L.addEventListener('input', () => store.setExpBParam('L_m', Number(el.L.value)));
  el.scale.addEventListener('change', () => store.setExpBParam('loadScale_kN', Number(el.scale.value)));

  el.P.addEventListener('input', () => {
    if (store.state.expB.autoRamp) store.toggleExpBRamp();
    store.setExpBParam('P_kN', Number(el.P.value));
  });

  el.PMinus.addEventListener('click', () => {
    const eB = store.state.expB;
    const step = eB.loadScale_kN * 0.005;
    store.setExpBParam('P_kN', eB.pressCommand_kN - step);
  });

  el.PPlus.addEventListener('click', () => {
    const eB = store.state.expB;
    const step = eB.loadScale_kN * 0.005;
    store.setExpBParam('P_kN', eB.pressCommand_kN + step);
  });

  el.ramp.addEventListener('click', () => store.toggleExpBRamp());
  el.unload.addEventListener('click', () => store.unloadExpB());
  el.autoStopEnabled.addEventListener('change', () => {
    store.setExpBParam('autoStopEnabled', el.autoStopEnabled.checked);
  });
  el.autoStopWin.addEventListener('change', () => {
    store.setExpBParam('autoStopWindow_s', Number(el.autoStopWin.value));
  });

  el.record.addEventListener('click', () => {
    store.recordExpBMeasurement();
    const total = store.trialLog.count('expB');
    el.feedback.textContent = `Medición #${total} guardada en la tabla.`;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      if (!store.state.expB.autoLogEnabled) {
        el.feedback.textContent = '';
      }
    }, 2200);
  });

  el.autoLogDt.addEventListener('change', () => {
    store.setExpBAutoLogInterval(Number(el.autoLogDt.value));
  });

  el.autoLogToggle.addEventListener('click', () => {
    store.toggleExpBAutoLog();
  });

  function formatLoad(pKn, scaleKn) {
    if (scaleKn <= 2) return pKn.toFixed(3);
    if (scaleKn <= 20) return pKn.toFixed(2);
    return pKn.toFixed(1);
  }

  function syncControls() {
    const eB = store.state.expB;
    const mat = getMaterialById(eB.materialId);

    el.material.value = eB.materialId;
    el.specE.textContent = `${mat.E_GPa} GPa`;
    el.specSy.textContent = `${mat.sigmaY_MPa} MPa`;

    el.support.value = eB.supportId;
    el.d.value = String(eB.d_mm);
    el.dVal.textContent = `${eB.d_mm} mm`;

    el.L.value = eB.L_m.toFixed(2);
    el.LVal.textContent = `${eB.L_m.toFixed(2)} m`;

    el.scale.value = String(eB.loadScale_kN);
    el.P.max = String(eB.loadScale_kN);
    el.P.step = String(eB.loadScale_kN / 500);
    el.P.value = String(eB.pressCommand_kN);

    const pText = formatLoad(eB.sensors.P_kN, eB.loadScale_kN);
    el.PVal.textContent = `${pText} kN`;

    el.ramp.textContent = eB.autoRamp ? 'Pausar rampa' : 'Subir carga gradualmente';
    el.ramp.classList.toggle('btn-ramp-active', eB.autoRamp);
    el.ramp.classList.toggle('btn-primary', !eB.autoRamp);

    el.autoStopEnabled.checked = eB.autoStopEnabled;
    el.autoStopWin.value = String(eB.autoStopWindow_s);
    el.autoStopWin.disabled = !eB.autoStopEnabled;

    el.readP.textContent = pText;
    el.readDelta.textContent = eB.sensors.deltaLateral_mm.toFixed(2);
    el.readDL.textContent = eB.sensors.axialShortening_mm.toFixed(3);

    // Tarjeta de estado: solo muestra la clasificación del régimen cuando la probeta falla (modo ensayo activo)
    el.statusCard.classList.remove('status-idle', 'status-loading', 'status-buckling', 'status-yielding');
    if (eB.sensors.hasFailed && eB.sensors.failureRegime) {
      el.statusTitle.textContent = eB.sensors.failureRegime;
      el.statusDetail.textContent = eB.sensors.failureDetail || '';
      el.statusCard.classList.add(eB.sensors.isYieldingVisual ? 'status-yielding' : 'status-buckling');
    } else if (eB.pressCommand_kN > 0) {
      el.statusTitle.textContent = 'En carga — sin falla observada';
      el.statusDetail.textContent = 'Continúa aumentando P gradualmente hasta detectar inestabilidad o cedencia.';
      el.statusCard.classList.add('status-loading');
    } else {
      el.statusTitle.textContent = 'En espera (sin carga)';
      el.statusDetail.textContent = 'Sube la carga P gradualmente para observar el comportamiento de la probeta.';
      el.statusCard.classList.add('status-idle');
    }

    el.autoLogDt.value = String(eB.autoLogInterval_s);
    el.autoLogToggle.textContent = eB.autoLogEnabled
      ? '● Detener captura'
      : 'Captura automática';
    el.autoLogToggle.classList.toggle('btn-autolog-active', eB.autoLogEnabled);

    if (eB.autoLogEnabled) {
      el.feedback.textContent = `Capturando cada ${eB.autoLogInterval_s.toFixed(1)} s · ${store.trialLog.count('expB')} registros`;
    } else if (el.feedback.textContent.startsWith('Capturando cada')) {
      el.feedback.textContent = '';
    }
  }

  syncControls();

  return { syncControls };
}
