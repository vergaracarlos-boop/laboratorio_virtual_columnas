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
      'Aumenta la carga P gradualmente y perturba lateralmente la rótula central (botones o arrastre) para observar la respuesta.';
    daqTitle.textContent = 'Registrador de señal (DAQ) — θ(t) vs. tiempo';
    daqHint.textContent = 'Lectura continua del sensor angular de la rótula central.';
  } else {
    benchTitle.textContent = 'Prensa universal — Ensayo de columna circular maciza';
    benchHint.textContent =
      'Selecciona probeta y mordazas, sube la carga P gradualmente y observa la deformación en el banco y en el sensor LVDT.';
    syncDaqHeaderExpB();
  }
}

function syncDaqHeaderExpB() {
  const isDelta = store.state.expB.daqChannel === 'P_delta';
  daqTitle.textContent = isDelta
    ? 'Registrador de prensa (DAQ) — Carga P vs. Deflexión lateral δ'
    : 'Registrador de prensa (DAQ) — Carga P vs. Acortamiento axial ΔL';
  daqHint.textContent = isDelta
    ? 'Curva experimental en vivo registrada por la celda de carga y el sensor LVDT lateral.'
    : 'Curva experimental en vivo registrada por la celda de carga y el transductor axial.';

  for (const btn of channelButtons) {
    btn.classList.toggle('active', btn.dataset.channel === store.state.expB.daqChannel);
  }
}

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
    return;
  }
  if (reason.startsWith('expB')) {
    controlsExpB.syncControls();
    if (reason === 'expB-daq') {
      syncDaqHeaderExpB();
    }
  }
});

syncLayoutForTab();

let lastFrameTime = performance.now();

function animationLoop(now) {
  const dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;

  store.tick(dt);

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
