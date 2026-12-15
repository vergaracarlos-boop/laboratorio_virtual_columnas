import { createLabStore } from './state/store.js';
import { createRigidBarsRenderer } from './render/rigidBarsCanvas.js';
import { createColumnRenderer } from './render/columnCanvas.js';
import { createDaqPlotRenderer } from './render/daqPlotCanvas.js';
import { createControlsExpA } from './ui/controlsExpA.js';
import { createControlsExpB } from './ui/controlsExpB.js';
import { createTrialTableView } from './ui/trialTableView.js';

const store = createLabStore();

const benchCanvas = document.getElementById('bench-canvas');
const daqCanvas = document.getElementById('daq-canvas');
const benchTitle = document.getElementById('bench-title');
const benchHint = document.getElementById('bench-hint');
const daqTitle = document.getElementById('daq-title');
const daqHint = document.getElementById('daq-hint');
const daqChannelSelector = document.getElementById('daq-channel-selector');
const labClock = document.getElementById('lab-clock');
const labPowerBtn = document.getElementById('lab-power-btn');
const autoStopBanner = document.getElementById('auto-stop-banner');

const controlsExpAContainer = document.getElementById('controls-expA');
const controlsExpBContainer = document.getElementById('controls-expB');
const trialLogContainer = document.getElementById('trial-log-panel');

const rigidBarsRenderer = createRigidBarsRenderer(benchCanvas, store);
const columnRenderer = createColumnRenderer(benchCanvas, store);
const daqRenderer = createDaqPlotRenderer(daqCanvas, store);

const controlsExpA = createControlsExpA(controlsExpAContainer, store);
const controlsExpB = createControlsExpB(controlsExpBContainer, store);
const trialTable = createTrialTableView(trialLogContainer, store);

const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
const channelButtons = Array.from(document.querySelectorAll('.seg-btn'));

function syncPowerAndBanner() {
  const running = store.state.labRunning;
  labPowerBtn.textContent = running ? '■ Desactivar laboratorio' : '▶ Activar laboratorio';
  labPowerBtn.classList.toggle('btn-power-on', running);
  labPowerBtn.classList.toggle('btn-power-off', !running);
  labPowerBtn.setAttribute('aria-pressed', String(running));

  const activeExp = store.state.activeTab === 'expA' ? store.state.expA : store.state.expB;
  labClock.textContent = `t = ${activeExp.elapsedTime.toFixed(2)} s`;

  if (activeExp.autoStopTriggered && activeExp.autoStopReason) {
    autoStopBanner.textContent = activeExp.autoStopReason;
    autoStopBanner.classList.remove('hidden');
  } else {
    autoStopBanner.textContent = '';
    autoStopBanner.classList.add('hidden');
  }
}

function syncLayoutForTab() {
  const isExpA = store.state.activeTab === 'expA';

  for (const btn of tabButtons) {
    const active = btn.dataset.tab === store.state.activeTab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  }

  controlsExpAContainer.classList.toggle('hidden', !isExpA);
  controlsExpBContainer.classList.toggle('hidden', isExpA);
  daqChannelSelector.classList.toggle('hidden', isExpA);

  if (isExpA) {
    benchTitle.textContent = 'Banco de dos barras rígidas con resorte torsional';
    benchHint.textContent =
      'Activa el laboratorio, sube la carga P gradualmente y perturba lateralmente la rótula central (botones o arrastre).';
    daqTitle.textContent = 'Registrador de señal (DAQ) — θ(t) vs. tiempo';
    daqHint.textContent = 'Lectura continua del sensor angular de la rótula central.';
  } else {
    benchTitle.textContent = 'Prensa universal — Ensayo de columna circular maciza';
    benchHint.textContent =
      'Activa el laboratorio, selecciona probeta y mordazas, sube la carga P gradualmente y observa la deformación.';
    syncDaqHeaderExpB();
  }
  syncPowerAndBanner();
}

function syncDaqHeaderExpB() {
  const isDelta = store.state.expB.daqChannel === 'P_delta';
  daqTitle.textContent = isDelta
    ? 'Registrador de prensa (DAQ) — Carga P vs. Deflexión lateral δ'
    : 'Registrador de prensa (DAQ) — Carga P vs. Acortamiento axial ΔL';
  daqHint.textContent = isDelta
    ? 'Curva experimental en vivo registrada por la celda de carga y el sensor láser lateral.'
    : 'Curva experimental en vivo registrada por la celda de carga y el transductor axial.';

  for (const btn of channelButtons) {
    btn.classList.toggle('active', btn.dataset.channel === store.state.expB.daqChannel);
  }
}

labPowerBtn.addEventListener('click', () => {
  store.toggleLabRunning();
});

for (const btn of tabButtons) {
  btn.addEventListener('click', () => {
    store.setActiveTab(btn.dataset.tab);
  });
}

for (const btn of channelButtons) {
  btn.addEventListener('click', () => {
    store.setExpBParam('daqChannel', btn.dataset.channel);
  });
}

store.subscribe((_state, reason) => {
  if (reason === 'tab') {
    syncLayoutForTab();
    controlsExpA.syncControls();
    controlsExpB.syncControls();
    trialTable.render();
    return;
  }
  if (reason === 'power') {
    syncPowerAndBanner();
    controlsExpA.syncControls();
    controlsExpB.syncControls();
    return;
  }
  if (reason === 'log' || reason === 'csv') {
    trialTable.render();
    if (store.state.activeTab === 'expA') {
      controlsExpA.syncControls();
    } else {
      controlsExpB.syncControls();
    }
    return;
  }
  if (reason.startsWith('expA')) {
    controlsExpA.syncControls();
    syncPowerAndBanner();
    return;
  }
  if (reason.startsWith('expB')) {
    controlsExpB.syncControls();
    if (reason === 'expB-daq') {
      syncDaqHeaderExpB();
    }
    syncPowerAndBanner();
  }
});

syncLayoutForTab();

let lastFrameTime = performance.now();

function animationLoop(now) {
  const dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;

  store.tick(dt);

  const activeExp = store.state.activeTab === 'expA' ? store.state.expA : store.state.expB;
  labClock.textContent = `t = ${activeExp.elapsedTime.toFixed(2)} s`;

  if (store.state.activeTab === 'expA') {
    rigidBarsRenderer.render();
    controlsExpA.syncSensors();
  } else {
    columnRenderer.render();
  }
  daqRenderer.render();

  requestAnimationFrame(animationLoop);
}

requestAnimationFrame(animationLoop);
