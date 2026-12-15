import { getMaterialById } from '../data/materials.js';
import { getSupportById } from '../data/supports.js';
import { evaluateBucklingShape, getSensorPositionXi } from '../physics/bucklingShapes.js';

/**
 * Renderizador Canvas 2D del Experimento B:
 * prensa universal de ensayo con probeta circular maciza, mordazas físicas,
 * regla graduada, línea de plomada vertical y sensor LVDT lateral.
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

    if (!isTop) {
      drawGroundHatching(ctx, x, y + h, 42);
    }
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

    if (!isTop) {
      drawGroundHatching(ctx, x, y + 18, 38);
    }
  } else if (type === 'free') {
    // Extremo libre con platina de contacto superior que acompaña la punta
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

function drawLvdtSensor(ctx, targetX, targetY, standX, deltaMm) {
  ctx.save();
  // Pedestal vertical del LVDT a la derecha del cuerpo del sensor
  const postX = standX + 6;
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(postX, targetY + 40);
  ctx.lineTo(postX, targetY - 12);
  ctx.stroke();

  // Cuerpo del sensor LVDT
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.fillRect(standX - 38, targetY - 9, 44, 18);
  ctx.strokeRect(standX - 38, targetY - 9, 44, 18);

  // Vástago palpador hasta la superficie de la columna
  ctx.strokeStyle = '#0f5ea8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(standX - 38, targetY);
  ctx.lineTo(targetX, targetY);
  ctx.stroke();

  // Punta palpadora
  ctx.fillStyle = '#0f5ea8';
  ctx.beginPath();
  ctx.arc(targetX, targetY, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Etiqueta y lectura del instrumento (alineadas a la izquierda del pedestal)
  ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'right';
  ctx.fillText('LVDT δ', postX - 6, targetY - 15);
  ctx.fillStyle = '#0f5ea8';
  ctx.fillText(`${deltaMm.toFixed(2)} mm`, postX - 6, targetY + 23);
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

    const baseX = cssWidth * 0.45;
    const baseY = cssHeight - 52;
    // Altura visual responde suavemente a L ∈ [0.3, 3.0] m
    const minColH = 125;
    const maxColH = Math.min(285, cssHeight - 130);
    const lengthNorm = (eB.L_m - 0.3) / (3.0 - 0.3);
    const nominalColH = minColH + lengthNorm * (maxColH - minColH);

    // Acortamiento axial visual suave (exagerado levemente para que la cedencia sea observable)
    const visualShortenPx = Math.min(24, sensors.axialShortening_mm * 1.15);
    const colH = Math.max(95, nominalColH - visualShortenPx);
    const topY = baseY - colH;

    // Espesor visual proporcional al diámetro d ∈ [10, 60] mm
    const baseHalfW = 4 + ((eB.d_mm - 10) / 50) * 14;
    const maxVisualDeflectionPx = Math.min(78, cssWidth * 0.16);
    const ampPx = sensors.visualDeflectionRatio * maxVisualDeflectionPx;

    // Bastidor de la prensa universal (columnas guía laterales + cabezal)
    const frameHalfW = Math.max(120, Math.min(170, cssWidth * 0.28));
    ctx.save();
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    // Columnas guía del marco de prensa
    ctx.fillRect(baseX - frameHalfW - 8, 22, 10, baseY + 18);
    ctx.strokeRect(baseX - frameHalfW - 8, 22, 10, baseY + 18);
    ctx.fillRect(baseX + frameHalfW - 2, 22, 10, baseY + 18);
    ctx.strokeRect(baseX + frameHalfW - 2, 22, 10, baseY + 18);

    // Travesaño fijo superior de la prensa
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(baseX - frameHalfW - 14, 14, frameHalfW * 2 + 28, 16);
    ctx.strokeRect(baseX - frameHalfW - 14, 14, frameHalfW * 2 + 28, 16);

    // Cabezal móvil superior (desciende con el ensayo)
    const crossheadY = topY - (support.top === 'free' ? 16 : 26);
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#475569';
    ctx.fillRect(baseX - frameHalfW - 2, crossheadY - 14, frameHalfW * 2 + 4, 14);
    ctx.strokeRect(baseX - frameHalfW - 2, crossheadY - 14, frameHalfW * 2 + 4, 14);
    ctx.restore();

    // Regla graduada física a la izquierda
    drawMetricRuler(ctx, baseX - frameHalfW + 58, baseY, baseY - nominalColH, eB.L_m);

    // Línea de plomada vertical
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(baseX, topY - 12);
    ctx.lineTo(baseX, baseY + 8);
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
      const w = evaluateBucklingShape(support.id, xi);
      const cx = baseX + ampPx * w;

      // Abombamiento radial sutil en columnas muy cortas cuando fluyen
      const bulgeProfile = Math.sin(Math.PI * xi);
      const localHalfW = baseHalfW * (1 + sensors.bulgeRatio * bulgeProfile);

      centerLine.push({ x: cx, y, xi });
      leftEdge.push({ x: cx - localHalfW, y });
      rightEdge.push({ x: cx + localHalfW, y });
    }

    // Cuerpo de la probeta con sombreado cilíndrico realista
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

    const grad = ctx.createLinearGradient(baseX - baseHalfW, 0, baseX + baseHalfW + ampPx * 0.6, 0);
    grad.addColorStop(0, material.edgeColor);
    grad.addColorStop(0.32, material.highlightColor);
    grad.addColorStop(0.68, material.bodyColor);
    grad.addColorStop(1, material.edgeColor);

    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = material.edgeColor;
    ctx.lineWidth = 1.5;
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

    // Mordazas / apoyos mecánicos inferior y superior
    const topCenter = centerLine[samples];
    drawSupportFixture(ctx, support.bottom, baseX, baseY, false);
    drawSupportFixture(ctx, support.top, topCenter.x, topCenter.y, true);

    // Flecha de carga axial P sobre la punta/cabezal
    if (eB.P_kN > 0) {
      const loadFrac = eB.loadScale_kN > 0 ? eB.P_kN / eB.loadScale_kN : 0;
      const arrowLen = 18 + 26 * loadFrac;
      const arrowTipY = crossheadY - 14;
      drawArrow(ctx, topCenter.x, arrowTipY - arrowLen, topCenter.x, arrowTipY, '#dc2626', 3.4);
    }

    // Sensor LVDT lateral ubicado en la altura de máxima deflexión del apoyo
    const sensorXi = getSensorPositionXi(support.id);
    const sensorIdx = Math.round(sensorXi * samples);
    const sensorPoint = rightEdge[Math.min(samples, Math.max(0, sensorIdx))];
    const lvdtStandX = Math.min(cssWidth - 30, baseX + frameHalfW + 78);
    drawLvdtSensor(ctx, sensorPoint.x, sensorPoint.y, lvdtStandX, sensors.deltaLateral_mm);

    // Etiqueta de datos nominales de probeta montada (sin cálculos resueltos)
    ctx.save();
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'left';
    ctx.fillText(`Probeta: ${material.name}`, 14, 46);
    ctx.fillText(`d = ${eB.d_mm} mm | L = ${eB.L_m.toFixed(2)} m`, 14, 62);
    ctx.fillText(`Apoyo: ${support.label}`, 14, 78);

    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = eB.P_kN > 0 ? '#b91c1c' : '#64748b';
    ctx.textAlign = 'right';
    ctx.fillText(`P = ${eB.P_kN.toFixed(2)} kN`, cssWidth - 14, 46);
    ctx.restore();

    ctx.restore();
  }

  return { render };
}
