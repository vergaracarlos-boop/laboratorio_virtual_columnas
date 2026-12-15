/**
 * Registrador DAQ limpio (sin sombras, sin curvas teóricas ni líneas de referencia calculadas):
 * - Experimento A: gráfico simple θ(t) [°] vs. tiempo t [s]
 * - Experimento B: gráfico simple P [kN] vs. δ lateral [mm] o P [kN] vs. ΔL axial [mm]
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

function niceCeiling(value, minValue) {
  const safe = Math.max(value, minValue);
  const exp = Math.floor(Math.log10(safe));
  const base = Math.pow(10, exp);
  const frac = safe / base;
  let niceFrac = 1;
  if (frac <= 1) niceFrac = 1;
  else if (frac <= 2) niceFrac = 2;
  else if (frac <= 5) niceFrac = 5;
  else niceFrac = 10;
  return niceFrac * base;
}

function formatTick(val) {
  if (Math.abs(val) < 1e-9) return '0';
  if (Math.abs(val) >= 100) return val.toFixed(0);
  if (Math.abs(val) >= 10) return val.toFixed(1).replace(/\.0$/, '');
  if (Math.abs(val) >= 1) return val.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  return val.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
}

function drawPlotFrame(ctx, plot, xLabel, yLabel, xTicks, yTicks) {
  ctx.save();
  // Fondo blanco de papel milimetrado limpio
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(plot.left, plot.top, plot.width, plot.height);

  // Grilla simple
  ctx.strokeStyle = '#e5edf5';
  ctx.lineWidth = 1;

  for (const xt of xTicks) {
    ctx.beginPath();
    ctx.moveTo(xt.px, plot.top);
    ctx.lineTo(xt.px, plot.bottom);
    ctx.stroke();
  }
  for (const yt of yTicks) {
    ctx.beginPath();
    ctx.moveTo(plot.left, yt.px);
    ctx.lineTo(plot.right, yt.px);
    ctx.stroke();
  }

  // Marco de ejes
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);

  // Etiquetas de ticks
  ctx.fillStyle = '#475569';
  ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const xt of xTicks) {
    ctx.fillText(xt.label, xt.px, plot.bottom + 6);
  }

  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const yt of yTicks) {
    ctx.fillText(yt.label, plot.left - 7, yt.px);
  }

  // Títulos de ejes
  ctx.font = '600 11px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#334155';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(xLabel, plot.left + plot.width / 2, plot.bottom + 34);

  ctx.save();
  ctx.translate(15, plot.top + plot.height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(yLabel, 0, 0);
  ctx.restore();

  ctx.restore();
}

export function createDaqPlotRenderer(canvas, store) {
  function drawExpA(ctx, cssWidth, cssHeight) {
    const eA = store.state.expA;
    const series = eA.timeSeries;
    const plot = {
      left: 60,
      right: cssWidth - 18,
      top: 16,
      bottom: cssHeight - 40,
      width: Math.max(40, cssWidth - 78),
      height: Math.max(40, cssHeight - 56),
    };

    const tEnd = Math.max(15, eA.elapsedTime);
    const tStart = tEnd - 15;

    let maxAbsTheta = 10;
    for (const pt of series) {
      if (Math.abs(pt.thetaDeg) > maxAbsTheta) {
        maxAbsTheta = Math.abs(pt.thetaDeg);
      }
    }
    const yMax = maxAbsTheta <= 12 ? 15 : maxAbsTheta <= 28 ? 30 : 60;
    const yMin = -yMax;

    const mapX = (t) => plot.left + ((t - tStart) / (tEnd - tStart)) * plot.width;
    const mapY = (theta) => plot.bottom - ((theta - yMin) / (yMax - yMin)) * plot.height;

    const xTicks = [];
    for (let i = 0; i <= 5; i += 1) {
      const tVal = tStart + (15 * i) / 5;
      xTicks.push({ px: mapX(tVal), label: `${tVal.toFixed(0)}s` });
    }

    const yTicks = [];
    for (let i = 0; i <= 4; i += 1) {
      const yVal = yMin + ((yMax - yMin) * i) / 4;
      yTicks.push({ px: mapY(yVal), label: `${yVal.toFixed(0)}°` });
    }

    drawPlotFrame(ctx, plot, 'Tiempo t [s]', 'Ángulo θ [°]', xTicks, yTicks);

    // Línea base 0°
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(plot.left, mapY(0));
    ctx.lineTo(plot.right, mapY(0));
    ctx.stroke();

    // Trazo medido θ(t)
    if (series.length > 0) {
      ctx.beginPath();
      ctx.strokeStyle = '#0f5ea8';
      ctx.lineWidth = 2;
      series.forEach((pt, idx) => {
        const px = mapX(pt.t);
        const py = mapY(pt.thetaDeg);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      const last = series[series.length - 1];
      ctx.fillStyle = '#0f5ea8';
      ctx.beginPath();
      ctx.arc(mapX(last.t), mapY(last.thetaDeg), 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawExpB(ctx, cssWidth, cssHeight) {
    const eB = store.state.expB;
    const isDelta = eB.daqChannel === 'P_delta';
    const trace = eB.daqTrace;

    const plot = {
      left: 64,
      right: cssWidth - 18,
      top: 16,
      bottom: cssHeight - 40,
      width: Math.max(40, cssWidth - 82),
      height: Math.max(40, cssHeight - 56),
    };

    const yMax = eB.loadScale_kN;
    let maxXObserved = 0;
    for (const pt of trace) {
      const val = isDelta ? pt.delta_mm : pt.dL_mm;
      if (val > maxXObserved) maxXObserved = val;
    }
    const xMax = niceCeiling(maxXObserved * 1.15, isDelta ? 10 : 1);

    const mapX = (x) => plot.left + (Math.min(x, xMax) / xMax) * plot.width;
    const mapY = (p) => plot.bottom - (Math.min(p, yMax) / yMax) * plot.height;

    const xTicks = [];
    for (let i = 0; i <= 5; i += 1) {
      const val = (xMax * i) / 5;
      xTicks.push({ px: mapX(val), label: formatTick(val) });
    }

    const yTicks = [];
    for (let i = 0; i <= 4; i += 1) {
      const val = (yMax * i) / 4;
      yTicks.push({ px: mapY(val), label: formatTick(val) });
    }

    const xTitle = isDelta ? 'Deflexión lateral δ [mm]' : 'Acortamiento axial ΔL [mm]';
    drawPlotFrame(ctx, plot, xTitle, 'Carga axial P [kN]', xTicks, yTicks);

    ctx.save();
    // Trazo continuo del ensayo en curso
    if (trace.length > 0) {
      ctx.beginPath();
      ctx.strokeStyle = '#0f5ea8';
      ctx.lineWidth = 2.1;
      trace.forEach((pt, idx) => {
        const px = mapX(isDelta ? pt.delta_mm : pt.dL_mm);
        const py = mapY(pt.P_kN);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    // Marcas de puntos guardados con "Registrar medición" en la probeta actual
    for (const rec of eB.recordedPoints) {
      const px = mapX(isDelta ? rec.delta_mm : rec.dL_mm);
      const py = mapY(rec.P_kN);
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Punto en vivo del sensor actual
    const curX = mapX(isDelta ? eB.sensors.deltaLateral_mm : eB.sensors.axialShortening_mm);
    const curY = mapY(eB.sensors.P_kN);
    ctx.beginPath();
    ctx.arc(curX, curY, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.restore();
  }

  function render() {
    const { cssWidth, cssHeight, dpr } = resizeCanvasToDisplaySize(canvas);
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    if (store.state.activeTab === 'expA') {
      drawExpA(ctx, cssWidth, cssHeight);
    } else {
      drawExpB(ctx, cssWidth, cssHeight);
    }

    ctx.restore();
  }

  return { render };
}
