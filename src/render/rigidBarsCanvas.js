import { MAX_THETA_RAD, radToDeg } from '../physics/rigidBarsModel.js';

/**
 * Renderizador interactivo Canvas 2D para el Experimento A:
 * dos barras rígidas (L/2 c/u) articuladas con resorte torsional central Kt,
 * regla graduada, línea de plomada y arrastre lateral directo en la rótula central.
 */

function resizeCanvasToDisplaySize(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return { cssWidth: rect.width, cssHeight: rect.height, dpr };
}

function drawGroundHatching(ctx, cx, y, halfWidth) {
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - halfWidth, y);
  ctx.lineTo(cx + halfWidth, y);
  ctx.stroke();

  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#64748b';
  for (let x = cx - halfWidth + 6; x <= cx + halfWidth; x += 9) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 10);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTorsionalSpring(ctx, cx, cy, thetaRad) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2.4;
  ctx.beginPath();

  const turns = 2.75;
  const totalSteps = 80;
  const rInner = 8;
  const rOuter = 23;
  const windOffset = thetaRad * 0.4;

  for (let i = 0; i <= totalSteps; i += 1) {
    const frac = i / totalSteps;
    const angle = frac * turns * Math.PI * 2 + windOffset;
    const r = rInner + (rOuter - rInner) * frac;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawMetricRuler(ctx, x, yBottom, yTop, L_m) {
  ctx.save();
  const h = yBottom - yTop;
  ctx.strokeStyle = '#94a3b8';
  ctx.fillStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  ctx.beginPath();
  ctx.moveTo(x, yBottom);
  ctx.lineTo(x, yTop);
  ctx.stroke();

  const divisions = 6;
  for (let i = 0; i <= divisions; i += 1) {
    const frac = i / divisions;
    const y = yBottom - frac * h;
    const tickLen = i % 2 === 0 ? 10 : 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - tickLen, y);
    ctx.stroke();

    if (i % 2 === 0) {
      const val = (L_m * frac).toFixed(2);
      ctx.fillText(`${val} m`, x - 14, y);
    }
  }
  ctx.restore();
}

function drawArrow(ctx, x1, y1, x2, y2, color, width = 3) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = 10;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createRigidBarsRenderer(canvas, store) {
  let geometryCache = null;

  function computeGeometry(cssWidth, cssHeight, theta) {
    const marginTop = 76;
    const marginBottom = 46;
    const totalLengthPx = Math.max(150, Math.min(cssHeight - marginTop - marginBottom, 290));
    const halfLenPx = totalLengthPx / 2;

    const baseX = cssWidth * 0.54;
    const baseY = cssHeight - marginBottom;

    const hingeX = baseX + halfLenPx * Math.sin(theta);
    const hingeY = baseY - halfLenPx * Math.cos(theta);

    const topX = baseX;
    const topY = baseY - totalLengthPx * Math.cos(theta);

    return {
      baseX,
      baseY,
      hingeX,
      hingeY,
      topX,
      topY,
      halfLenPx,
      totalLengthPx,
      restTopY: baseY - totalLengthPx,
    };
  }

  function pointerToCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  function isNearHinge(pos) {
    if (!geometryCache) return false;
    const dx = pos.x - geometryCache.hingeX;
    const dy = pos.y - geometryCache.hingeY;
    return Math.hypot(dx, dy) <= 34;
  }

  function updateThetaFromPointer(pos) {
    if (!geometryCache) return;
    const dx = pos.x - geometryCache.baseX;
    const ratio = Math.max(-0.98, Math.min(0.98, dx / geometryCache.halfLenPx));
    const thetaRad = Math.max(-MAX_THETA_RAD, Math.min(MAX_THETA_RAD, Math.asin(ratio)));
    store.setExpADragging(true, thetaRad);
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (store.state.activeTab !== 'expA') return;
    const pos = pointerToCanvasCoords(event);
    if (isNearHinge(pos)) {
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = 'grabbing';
      updateThetaFromPointer(pos);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (store.state.activeTab !== 'expA') return;
    const pos = pointerToCanvasCoords(event);
    if (store.state.expA.isDragging) {
      updateThetaFromPointer(pos);
    } else {
      canvas.style.cursor = isNearHinge(pos) ? 'grab' : 'default';
    }
  });

  const endDrag = () => {
    if (store.state.activeTab !== 'expA') return;
    if (store.state.expA.isDragging) {
      store.setExpADragging(false);
      canvas.style.cursor = 'default';
    }
  };

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  function render() {
    const { cssWidth, cssHeight, dpr } = resizeCanvasToDisplaySize(canvas);
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const eA = store.state.expA;
    const theta = eA.simState.theta;
    const geom = computeGeometry(cssWidth, cssHeight, theta);
    geometryCache = geom;

    // Cuadrícula sutil de laboratorio
    ctx.strokeStyle = '#eef3f8';
    ctx.lineWidth = 1;
    for (let x = 24; x < cssWidth; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cssHeight);
      ctx.stroke();
    }
    for (let y = 24; y < cssHeight; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cssWidth, y);
      ctx.stroke();
    }

    // Regla métrica física a la izquierda
    drawMetricRuler(ctx, Math.max(76, geom.baseX - geom.halfLenPx - 55), geom.baseY, geom.restTopY, eA.L);

    // Línea de plomada vertical de referencia
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(geom.baseX, geom.restTopY - 26);
    ctx.lineTo(geom.baseX, geom.baseY + 8);
    ctx.stroke();
    ctx.restore();

    // Guías verticales superiores del carro de carga
    const railHalfW = 16;
    ctx.save();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(geom.baseX - railHalfW, geom.restTopY - 26);
    ctx.lineTo(geom.baseX - railHalfW, geom.baseY - geom.totalLengthPx * Math.cos(MAX_THETA_RAD) + 18);
    ctx.moveTo(geom.baseX + railHalfW, geom.restTopY - 26);
    ctx.lineTo(geom.baseX + railHalfW, geom.baseY - geom.totalLengthPx * Math.cos(MAX_THETA_RAD) + 18);
    ctx.stroke();
    ctx.restore();

    // Topes mecánicos laterales (±55°)
    const stopDist = geom.halfLenPx * Math.sin(MAX_THETA_RAD);
    const stopY = geom.baseY - geom.halfLenPx * Math.cos(MAX_THETA_RAD);
    ctx.save();
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.fillRect(geom.baseX - stopDist - 12, stopY - 12, 8, 24);
    ctx.strokeRect(geom.baseX - stopDist - 12, stopY - 12, 8, 24);
    ctx.fillRect(geom.baseX + stopDist + 4, stopY - 12, 8, 24);
    ctx.strokeRect(geom.baseX + stopDist + 4, stopY - 12, 8, 24);
    ctx.restore();

    // Apoyo articulado inferior A
    ctx.save();
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(geom.baseX, geom.baseY);
    ctx.lineTo(geom.baseX - 18, geom.baseY + 20);
    ctx.lineTo(geom.baseX + 18, geom.baseY + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawGroundHatching(ctx, geom.baseX, geom.baseY + 20, 44);

    // Carro guía superior C
    ctx.save();
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.fillRect(geom.topX - 14, geom.topY - 12, 28, 24);
    ctx.strokeRect(geom.topX - 14, geom.topY - 12, 28, 24);
    ctx.restore();

    // Barras rígidas AB y BC
    const drawBar = (x1, y1, x2, y2) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#7c8ea6';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    drawBar(geom.baseX, geom.baseY, geom.hingeX, geom.hingeY);
    drawBar(geom.hingeX, geom.hingeY, geom.topX, geom.topY);

    // Resorte torsional espiral en rótula central B
    drawTorsionalSpring(ctx, geom.hingeX, geom.hingeY, theta);

    // Pasadores A, B, C
    const drawPin = (x, y, radius, fill) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
      ctx.restore();
    };

    drawPin(geom.baseX, geom.baseY, 6, '#f8fafc');
    drawPin(geom.topX, geom.topY, 6, '#f8fafc');

    // Rótula central interactiva B
    if (eA.isDragging) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(geom.hingeX, geom.hingeY, 27, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 94, 168, 0.14)';
      ctx.fill();
      ctx.restore();
    }
    drawPin(geom.hingeX, geom.hingeY, 8, '#fbbf24');

    // Flecha de carga axial P
    const loadFrac = eA.loadScale_N > 0 ? eA.P_N / eA.loadScale_N : 0;
    if (eA.P_N > 0) {
      const arrowLen = 22 + 34 * loadFrac;
      drawArrow(ctx, geom.topX, geom.topY - 14 - arrowLen, geom.topX, geom.topY - 14, '#dc2626', 3.4);
    }

    // Etiqueta de carga P
    ctx.save();
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = eA.P_N > 0 ? '#b91c1c' : '#64748b';
    ctx.textAlign = 'left';
    ctx.fillText(`P = ${eA.P_N.toFixed(1)} N`, geom.topX + 24, geom.topY - 18);
    ctx.restore();

    // Flecha visual temporal al aplicar perturbación lateral
    if (eA.perturbationArrow.ttl > 0 && eA.perturbationArrow.dir !== 0) {
      const dir = eA.perturbationArrow.dir;
      const alpha = Math.min(1, eA.perturbationArrow.ttl / 0.3);
      ctx.save();
      ctx.globalAlpha = alpha;
      const startX = geom.hingeX - dir * 56;
      const endX = geom.hingeX - dir * 18;
      drawArrow(ctx, startX, geom.hingeY, endX, geom.hingeY, '#0f5ea8', 3.2);
      ctx.restore();
    }

    // Indicador de ángulo θ junto a la base (solo lectura geométrica)
    ctx.save();
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'left';
    ctx.fillText(`θ = ${radToDeg(theta).toFixed(1)}°`, geom.hingeX + 30, geom.hingeY + 4);
    ctx.fillStyle = '#64748b';
    ctx.fillText(`Kt = ${eA.Kt} N·m/rad`, 16, 22);
    ctx.fillText(`L = ${eA.L.toFixed(2)} m (2 × ${(eA.L / 2).toFixed(2)} m)`, 16, 38);
    ctx.restore();

    ctx.restore();
  }

  return { render };
}
