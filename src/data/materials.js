/**
 * Catálogo nominal de probetas en unidades SI (referencia Beer & Johnston, Cap. 10).
 * Solo entrega propiedades nominales del fabricante (E y σY), sin resultados calculados.
 */
export const MATERIALS = Object.freeze([
  Object.freeze({
    id: 'acero-a36',
    name: 'Acero A36',
    E_GPa: 200,
    sigmaY_MPa: 250,
    bodyColor: '#5b6777',
    highlightColor: '#9fb0c4',
    edgeColor: '#334155',
  }),
  Object.freeze({
    id: 'acero-a992',
    name: 'Acero A992',
    E_GPa: 200,
    sigmaY_MPa: 345,
    bodyColor: '#434f5e',
    highlightColor: '#8d9eb3',
    edgeColor: '#1e293b',
  }),
  Object.freeze({
    id: 'aluminio-6061',
    name: 'Aluminio 6061-T6',
    E_GPa: 69,
    sigmaY_MPa: 276,
    bodyColor: '#98a6b8',
    highlightColor: '#dde5ef',
    edgeColor: '#64748b',
  }),
  Object.freeze({
    id: 'laton',
    name: 'Latón',
    E_GPa: 105,
    sigmaY_MPa: 200,
    bodyColor: '#b58b2a',
    highlightColor: '#ebd083',
    edgeColor: '#785814',
  }),
]);

export function getMaterialById(id) {
  const found = MATERIALS.find((m) => m.id === id);
  if (!found) {
    throw new Error(`Material desconocido: ${id}`);
  }
  return found;
}
