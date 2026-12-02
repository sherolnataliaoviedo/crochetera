import type { AlmacenDatos } from './almacenDatos';

export interface DatosLana {
  nombre: string;
  gramosOvillo: number;
  precioOvillo: number;
}

export interface LanaGuardada extends DatosLana {
  id: string;
}

export const claveLanas = 'crochetera.lanas';

function esLana(valor: unknown): valor is LanaGuardada {
  if (typeof valor !== 'object' || valor === null) return false;
  const lana = valor as Partial<LanaGuardada>;
  return typeof lana.id === 'string' && lana.id.length > 0
    && typeof lana.nombre === 'string' && lana.nombre.trim().length > 0
    && typeof lana.gramosOvillo === 'number' && Number.isFinite(lana.gramosOvillo) && lana.gramosOvillo > 0
    && typeof lana.precioOvillo === 'number' && Number.isFinite(lana.precioOvillo) && lana.precioOvillo >= 0;
}

function leerGuardadas(almacen: AlmacenDatos): LanaGuardada[] {
  const datos = almacen.getItem(claveLanas);
  if (datos === null) return [];
  const valor: unknown = JSON.parse(datos);
  return Array.isArray(valor) ? valor.filter(esLana) : [];
}

export function leerLanas(almacen: AlmacenDatos = localStorage) {
  try {
    return leerGuardadas(almacen);
  } catch {
    return [];
  }
}

export function editarLana(datos: DatosLana, id: string | undefined, almacen: AlmacenDatos) {
  const lanas = leerGuardadas(almacen);
  const lana = { ...datos, id: id ?? crypto.getRandomValues(new Uint32Array(4)).join('-') };
  if (id !== undefined && !lanas.some((guardada) => guardada.id === id)) {
    throw new Error('La lana ya no está guardada.');
  }
  const actualizadas = id === undefined
    ? [lana, ...lanas]
    : lanas.map((guardada) => guardada.id === id ? lana : guardada);
  almacen.setItem(claveLanas, JSON.stringify(actualizadas));
  return { lanas: actualizadas, lana };
}

export function borrarLana(id: string, almacen: AlmacenDatos) {
  const lanas = leerGuardadas(almacen).filter((lana) => lana.id !== id);
  almacen.setItem(claveLanas, JSON.stringify(lanas));
  return lanas;
}