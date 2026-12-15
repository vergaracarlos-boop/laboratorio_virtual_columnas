/**
 * Registro de mediciones experimentales crudas (Experimento A y Experimento B).
 * Almacena únicamente datos del montaje y lecturas directas de sensores en SI,
 * sin valores teóricos resueltos ni diagnósticos precalculados.
 */

export const EXP_A_COLUMNS = Object.freeze([
  Object.freeze({ key: 'index', label: '#' }),
  Object.freeze({ key: 't_s', label: 't [s]' }),
  Object.freeze({ key: 'Kt_Nm_rad', label: 'Kt [N·m/rad]' }),
  Object.freeze({ key: 'L_m', label: 'L [m]' }),
  Object.freeze({ key: 'theta0_deg', label: 'θ0 [°]' }),
  Object.freeze({ key: 'P_N', label: 'P [N]' }),
  Object.freeze({ key: 'theta_deg', label: 'θ [°]' }),
  Object.freeze({ key: 'deltaCentral_mm', label: 'δ central [mm]' }),
]);

export const EXP_B_COLUMNS = Object.freeze([
  Object.freeze({ key: 'index', label: '#' }),
  Object.freeze({ key: 't_s', label: 't [s]' }),
  Object.freeze({ key: 'material', label: 'Material' }),
  Object.freeze({ key: 'E_GPa', label: 'E [GPa]' }),
  Object.freeze({ key: 'sigmaY_MPa', label: 'σY [MPa]' }),
  Object.freeze({ key: 'support', label: 'Apoyo' }),
  Object.freeze({ key: 'd_mm', label: 'd [mm]' }),
  Object.freeze({ key: 'L_m', label: 'L [m]' }),
  Object.freeze({ key: 'P_kN', label: 'P [kN]' }),
  Object.freeze({ key: 'deltaLateral_mm', label: 'δ lateral [mm]' }),
  Object.freeze({ key: 'axialShortening_mm', label: 'ΔL axial [mm]' }),
]);

/**
 * Columnas exclusivas de exportación CSV para Experimento B:
 * incluye la columna de régimen de falla y añade `seed_id` únicamente
 * como última columna técnica del archivo descargado (oculta en la tabla visible).
 */
export const EXP_B_CSV_COLUMNS = Object.freeze([
  ...EXP_B_COLUMNS,
  Object.freeze({ key: 'regime', label: 'Régimen' }),
  Object.freeze({ key: 'seed_id', label: 'seed_id' }),
]);

function roundTo(value, decimals) {
  const factor = Math.pow(10, decimals);
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

export function createTrialLog() {
  let nextId = 1;
  const records = {
    expA: [],
    expB: [],
  };

  function addExpARecord({ t_s = 0, Kt_Nm_rad, L_m, theta0_deg, P_N, theta_deg, deltaCentral_mm }) {
    const entry = Object.freeze({
      id: nextId++,
      t_s: roundTo(t_s, 2),
      Kt_Nm_rad: roundTo(Kt_Nm_rad, 1),
      L_m: roundTo(L_m, 2),
      theta0_deg: roundTo(theta0_deg, 2),
      P_N: roundTo(P_N, 2),
      theta_deg: roundTo(theta_deg, 2),
      deltaCentral_mm: roundTo(deltaCentral_mm, 2),
    });
    records.expA.push(entry);
    return entry;
  }

  function addExpBRecord({
    t_s = 0,
    material,
    E_GPa,
    sigmaY_MPa,
    support,
    d_mm,
    L_m,
    P_kN,
    deltaLateral_mm,
    axialShortening_mm,
    regime = 'Sin falla',
    seed_id = '',
  }) {
    const entry = Object.freeze({
      id: nextId++,
      t_s: roundTo(t_s, 2),
      material: String(material),
      E_GPa: roundTo(E_GPa, 1),
      sigmaY_MPa: roundTo(sigmaY_MPa, 1),
      support: String(support),
      d_mm: roundTo(d_mm, 1),
      L_m: roundTo(L_m, 2),
      P_kN: roundTo(P_kN, 3),
      deltaLateral_mm: roundTo(deltaLateral_mm, 3),
      axialShortening_mm: roundTo(axialShortening_mm, 4),
      regime: String(regime),
      seed_id: String(seed_id),
    });
    records.expB.push(entry);
    return entry;
  }

  function removeRecord(experiment, id) {
    const list = records[experiment];
    if (!list) return false;
    const idx = list.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    list.splice(idx, 1);
    return true;
  }

  function clear(experiment) {
    if (!records[experiment]) return;
    records[experiment].length = 0;
  }

  function getRecords(experiment) {
    const list = records[experiment] ?? [];
    return list.map((row, idx) => ({
      index: idx + 1,
      ...row,
    }));
  }

  function count(experiment) {
    return (records[experiment] ?? []).length;
  }

  return {
    addExpARecord,
    addExpBRecord,
    removeRecord,
    clear,
    getRecords,
    count,
  };
}
