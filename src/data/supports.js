/**
 * Configuraciones físicas de mordazas/apoyos (Beer Cap. 10: 10.1A y 10.1B).
 * El factor K es usado únicamente por el motor físico interno y no se muestra en pantalla.
 */
export const SUPPORTS = Object.freeze([
  Object.freeze({
    id: 'pinned-pinned',
    label: 'Articulado–Articulado',
    bottom: 'pinned',
    top: 'pinned',
    K: 1.0,
  }),
  Object.freeze({
    id: 'fixed-free',
    label: 'Empotrado–Libre',
    bottom: 'fixed',
    top: 'free',
    K: 2.0,
  }),
  Object.freeze({
    id: 'fixed-fixed',
    label: 'Empotrado–Empotrado',
    bottom: 'fixed',
    top: 'fixed',
    K: 0.5,
  }),
  Object.freeze({
    id: 'fixed-pinned',
    label: 'Empotrado–Articulado',
    bottom: 'fixed',
    top: 'pinned',
    K: 0.7,
  }),
]);

export function getSupportById(id) {
  const found = SUPPORTS.find((s) => s.id === id);
  if (!found) {
    throw new Error(`Condición de apoyo desconocida: ${id}`);
  }
  return found;
}
