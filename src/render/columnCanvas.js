import { getMaterialById } from '../data/materials.js';
import { getSupportById } from '../data/supports.js';
import { evaluateBucklingShape, getSensorPositionXi } from '../physics/bucklingShapes.js';

/**
 * Renderizador Canvas 2D del Experimento B:
 * prensa universal con marco superior (cabezal móvil) e inferior (mesa base)
 * en contacto directo con los apoyos, regla graduada, línea de plomada y
 * sensor óptico láser rojo fijado al pilar derecho del marco.
 * No muestra cálculos teóricos ni anotaciones de K, Le o Pcr.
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

function drawSupportFixture(ctx, type, x, y, isTop) {
  ctx.save();
  if (type === 'fixed') {
    const h = 18;
    const yStart = isTop ? y - h : y;
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.8;
    ctx.fillRect(x - 28, yStart, 56, h);
    ctx.strokeRect(x - 28, yStart, 56, h);

    // Pernos de mordaza
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(x - 18, yStart + h / 2, 3, 0, Math.PI * 2);
    ctx.arc(x + 18, yStart + h / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'pinned') {
    const dir = isTop ? -1 : 1;
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 16, y + dir * 18);
    ctx.lineTo(x + 16, y + dir * 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.stroke();
  } else if (type === 'free') {
    // Extremo libre con platina deslizante superior en contacto con el cabezal
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.fillRect(x - 14, y - 6, 28, 6);
    ctx.strokeRect(x - 14, y - 6, 28, 6);
  }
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
      ctx.fillText(`${(L_m * frac).toFixed(2)} m`, x - 14, y);
    }
  }
  ctx.restore();
}

function drawArrow(ctx, x1, y1, x2, y2, color, width = 3.2) {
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

function drawLaserSensorOnPillar(ctx, targetX, targetY, pillarInnerX, pillarWidth, deltaMm) {
  ctx.save();

  const bodyW = 38;
  const bodyH = 16;
  const bodyX = pillarInnerX - bodyW;
  const bodyY = targetY - bodyH / 2;

  // Abrazadera de fijación abrazando el pilar derecho del marco
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.2;
  ctx.fillRect(pillarInnerX - 2, targetY - 12, pillarWidth + 4, 24);
  ctx.strokeRect(pillarInnerX - 2, targetY - 12, pillarWidth + 4, 24);

  // Haz láser rojo tenue (halo difuso + núcleo fino)
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.16)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(bodyX, targetY);
  ctx.lineTo(targetX, targetY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(220, 38, 38, 0.52)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(bodyX, targetY);
  ctx.lineTo(targetX, targetY);
  ctx.stroke();

  // Punto láser rojo suave sobre la superficie de la columna
  ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
  ctx.beginPath();
  ctx.arc(targetX, targetY, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(220, 38, 38, 0.82)';
  ctx.beginPath();
  ctx.arc(targetX, targetY, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Cuerpo del sensor óptico fijado al pilar
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.fillRect(bodyX, bodyY, bodyW, bodyH);
  ctx.strokeRect(bodyX, bodyY, bodyW, bodyH);

  // Lente emisora frontal
  ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
  ctx.fillRect(bodyX - 2, targetY - 3, 2.5, 6);

  // Etiqueta y lectura digital limpias junto al sensor (sin invadir el pilar)
  ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'right';
  ctx.fillText('LVDT δ', pillarInnerX - 5, targetY - 14);
  ctx.fillStyle = '#b91c1c';
  ctx.fillText(`${deltaMm.toFixed(2)} mm`, pillarInnerX - 5, targetY + 22);

  ctx.restore();
}

export function createColumnRenderer(canvas, store) {
  function render() {
    const { cssWidth, cssHeight, dpr } = resizeCanvasToDisplaySize(canvas);
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const eB = store.state.expB;
    const material = getMaterialById(eB.materialId);
    const support = getSupportById(eB.supportId);
    const sensors = eB.sensors;

    // Fondo cuadriculado limpio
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

    const baseX = cssWidth * 0.5;
    const baseY = cssHeight - 46;
    const minColH = 120;
    const maxColH = Math.min(255, cssHeight - 155);
    const lengthNorm = (eB.L_m - 0.3) / (3.0 - 0.3);
    const nominalColH = minColH + lengthNorm * (maxColH - minColH);

    // Acortamiento axial visual (más pronunciado cuando ocurre cedencia en columna corta)
    const visualShortenPx = sensors.isYieldingVisual
      ? Math.min(34, 8 + sensors.axialShortening_mm * 5.5)
      : Math.min(24, sensors.axialShortening_mm * 1.15);
    const colH = Math.max(82, nominalColH - visualShortenPx);
    const topY = baseY - colH;

    // Espesor visual proporcional al diámetro d ∈ [10, 60] mm
    const baseHalfW = 4 + ((eB.d_mm - 10) / 50) * 14;
    const maxVisualDeflectionPx = Math.min(72, cssWidth * 0.14);
    const ampPx = sensors.isYieldingVisual ? 0 : sensors.visualDeflectionRatio * maxVisualDeflectionPx;

    // Geometría del bastidor cerrado de la prensa universal
    const pillarW = 10;
    const frameHalfW = Math.max(150, Math.min(205, cssWidth * 0.34));
    const leftPillarX = baseX - frameHalfW - pillarW;
    const rightPillarInnerX = baseX + frameHalfW;
    const frameTopY = 30;
    const topBeamH = 12;

    // Mesa inferior en contacto directo con la base del apoyo inferior (baseY + 18)
    const lowerSupportH = 18;
    const lowerBeamTopY = baseY + lowerSupportH;
    const lowerBeamH = 16;

    // Cabezal móvil superior en contacto directo con el tope del apoyo superior
    const upperSupportH = support.top === 'free' ? 6 : 18;
    const crossheadBottomY = topY - upperSupportH;
    const crossheadH = 14;
    const crossheadTopY = crossheadBottomY - crossheadH;

    ctx.save();
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;

    // Pilares guía verticales izquierdo y derecho (conectan viga superior y mesa inferior)
    const pillarH = lowerBeamTopY + lowerBeamH - frameTopY;
    ctx.fillRect(leftPillarX, frameTopY, pillarW, pillarH);
    ctx.strokeRect(leftPillarX, frameTopY, pillarW, pillarH);
    ctx.fillRect(rightPillarInnerX, frameTopY, pillarW, pillarH);
    ctx.strokeRect(rightPillarInnerX, frameTopY, pillarW, pillarH);

    // Travesaño fijo superior de la prensa
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(leftPillarX - 6, frameTopY, frameHalfW * 2 + pillarW * 2 + 12, topBeamH);
    ctx.strokeRect(leftPillarX - 6, frameTopY, frameHalfW * 2 + pillarW * 2 + 12, topBeamH);

    // Mesa base inferior en contacto directo con el apoyo inferior
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#475569';
    ctx.fillRect(leftPillarX - 6, lowerBeamTopY, frameHalfW * 2 + pillarW * 2 + 12, lowerBeamH);
    ctx.strokeRect(leftPillarX - 6, lowerBeamTopY, frameHalfW * 2 + pillarW * 2 + 12, lowerBeamH);

    // Cabezal móvil superior en contacto directo con el apoyo superior
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#475569';
    ctx.fillRect(leftPillarX + pillarW - 2, crossheadTopY, frameHalfW * 2 + 4, crossheadH);
    ctx.strokeRect(leftPillarX + pillarW - 2, crossheadTopY, frameHalfW * 2 + 4, crossheadH);
    ctx.restore();

    // Regla graduada física dentro del marco a la izquierda
    drawMetricRuler(ctx, leftPillarX + pillarW + 64, baseY, baseY - nominalColH, eB.L_m);

    // Línea de plomada vertical
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(baseX, crossheadBottomY);
    ctx.lineTo(baseX, lowerBeamTopY);
    ctx.stroke();
    ctx.restore();

    // Puntos de la línea media de la columna deformada
    const samples = 64;
    const leftEdge = [];
    const rightEdge = [];
    const centerLine = [];

    for (let i = 0; i <= samples; i += 1) {
      const xi = i / samples;
      const y = baseY - xi * colH;
      // Sin deflexión lateral sinusoidal en falla por resistencia (cedencia)
      const w = sensors.isYieldingVisual ? 0 : evaluateBucklingShape(support.id, xi);
      const cx = baseX + ampPx * w;

      // Efecto barril simétrico en la zona central durante falla por resistencia (cedencia)
      const bulgeProfile = sensors.isYieldingVisual ? Math.pow(Math.sin(Math.PI * xi), 1.25) : 0;
      const localHalfW = baseHalfW * (1 + sensors.bulgeRatio * bulgeProfile);

      centerLine.push({ x: cx, y, xi });
      leftEdge.push({ x: cx - localHalfW, y });
      rightEdge.push({ x: cx + localHalfW, y });
    }

    // Cuerpo de la probeta con sombreado cilíndrico (o rojo de fluencia en cedencia)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftEdge[0].x, leftEdge[0].y);
    for (let i = 1; i <= samples; i += 1) {
      ctx.lineTo(leftEdge[i].x, leftEdge[i].y);
    }
    for (let i = samples; i >= 0; i -= 1) {
      ctx.lineTo(rightEdge[i].x, rightEdge[i].y);
    }
    ctx.closePath();

    const maxHalfW = baseHalfW * (1 + (sensors.isYieldingVisual ? sensors.bulgeRatio : 0));
    const grad = ctx.createLinearGradient(baseX - maxHalfW, 0, baseX + maxHalfW + ampPx * 0.6, 0);
    if (sensors.isYieldingVisual) {
      grad.addColorStop(0, '#7f1d1d');
      grad.addColorStop(0.32, '#f87171');
      grad.addColorStop(0.68, '#dc2626');
      grad.addColorStop(1, '#7f1d1d');
    } else {
      grad.addColorStop(0, material.edgeColor);
      grad.addColorStop(0.32, material.highlightColor);
      grad.addColorStop(0.68, material.bodyColor);
      grad.addColorStop(1, material.edgeColor);
    }

    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = sensors.isYieldingVisual ? '#991b1b' : material.edgeColor;
    ctx.lineWidth = sensors.isYieldingVisual ? 2.0 : 1.5;
    ctx.stroke();

    // Eje neutro central tenue de la probeta
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(centerLine[0].x, centerLine[0].y);
    for (let i = 1; i <= samples; i += 1) {
      ctx.lineTo(centerLine[i].x, centerLine[i].y);
    }
    ctx.stroke();
    ctx.restore();

    // Mordazas / apoyos mecánicos inferior y superior (en contacto con ambos travesaños)
    const topCenter = centerLine[samples];
    drawSupportFixture(ctx, support.bottom, baseX, baseY, false);
    drawSupportFixture(ctx, support.top, topCenter.x, topCenter.y, true);

    // Flecha de carga axial P tocando el borde superior del cabezal móvil
    if (sensors.P_kN > 0) {
      const loadFrac = eB.loadScale_kN > 0 ? sensors.P_kN / eB.loadScale_kN : 0;
      const arrowLen = 16 + 24 * loadFrac;
      const arrowX = support.top === 'free' ? topCenter.x : baseX;
      drawArrow(ctx, arrowX, Math.max(frameTopY + topBeamH + 2, crossheadTopY - arrowLen), arrowX, crossheadTopY, '#dc2626', 3.4);
    }

    // Sensor óptico láser rojo fijado al pilar derecho del marco
    const sensorXi = getSensorPositionXi(support.id);
    const sensorIdx = Math.round(sensorXi * samples);
    const sensorPoint = rightEdge[Math.min(samples, Math.max(0, sensorIdx))];
    drawLaserSensorOnPillar(
      ctx,
      sensorPoint.x,
      sensorPoint.y,
      rightPillarInnerX,
      pillarW,
      sensors.deltaLateral_mm,
    );

    // Banda superior limpia con datos nominales de probeta montada (sin superponerse al marco)
    ctx.save();
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'left';
    ctx.fillText(
      `${material.name} · d=${eB.d_mm} mm · L=${eB.L_m.toFixed(2)} m · ${support.label}`,
      14,
      19,
    );

    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = sensors.P_kN > 0 ? '#b91c1c' : '#64748b';
    ctx.textAlign = 'right';
    ctx.fillText(`P = ${sensors.P_kN.toFixed(2)} kN`, cssWidth - 14, 19);
    ctx.restore();

    ctx.restore();
  }

  return { render };
}
