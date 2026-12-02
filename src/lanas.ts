export interface DatosLana {
  nombre: string;
  gramosOvillo: number;
  precioOvillo: number;
}

export interface LanaGuardada extends DatosLana {
  id: string;
}

const clave = 'crochetera.lanas';

function esLana(valor: unknown): valor is LanaGuardada {
  if (typeof valor !== 'object' || valor === null) return false;
  const lana = valor as Partial<LanaGuardada>;
  return typeof lana.id === 'string' && lana.id.length > 0
    && typeof lana.nombre === 'string' && lana.nombre.trim().length > 0
    && typeof lana.gramosOvillo === 'number' && Number.isFinite(lana.gramosOvillo) && lana.gramosOvillo > 0
    && typeof lana.precioOvillo === 'number' && Number.isFinite(lana.precioOvillo) && lana.precioOvillo >= 0;
}

function leerGuardadas(): LanaGuardada[] {
  const datos = localStorage.getItem(clave);
  if (datos === null) return [];
  const valor: unknown = JSON.parse(datos);
  return Array.isArray(valor) ? valor.filter(esLana) : [];
}

export function leerLanas() {
  try {
    return leerGuardadas();
  } catch {
    return [];
  }
}

export function editarLana(datos: DatosLana, id?: string) {
  const lanas = leerGuardadas();
  const lana = { ...datos, id: id ?? crypto.getRandomValues(new Uint32Array(4)).join('-') };
  if (id !== undefined && !lanas.some((guardada) => guardada.id === id)) {
    throw new Error('La lana ya no está guardada.');
  }
  const actualizadas = id === undefined
    ? [lana, ...lanas]
    : lanas.map((guardada) => guardada.id === id ? lana : guardada);
  localStorage.setItem(clave, JSON.stringify(actualizadas));
  return { lanas: actualizadas, lana };
}

export function borrarLana(id: string) {
  const lanas = leerGuardadas().filter((lana) => lana.id !== id);
  localStorage.setItem(clave, JSON.stringify(lanas));
  return lanas;
}