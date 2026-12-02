import type { AlmacenDatos } from './almacenDatos';
import type { DatosPatron, ResultadoPatron } from './calculos';

export interface Estimacion {
  id: string;
  pruebaNombre: string;
  lanaNombre: string;
  datos: Required<DatosPatron>;
  resultado: ResultadoPatron;
}

export interface Trabajo {
  nombreTrabajo: string;
  horasReales?: number;
}

export interface CalculoGuardado extends Estimacion, Trabajo {
  fecha: number;
}

export const claveHistorial = 'crochetera.historial';

function esRegistroNumerico(valor: unknown, campos: string[]) {
  if (typeof valor !== 'object' || valor === null) return false;
  const registro = valor as Record<string, unknown>;
  return campos.every((campo) => typeof registro[campo] === 'number'
    && Number.isFinite(registro[campo]) && registro[campo] >= 0);
}

function esGuardado(valor: unknown): valor is Estimacion & Partial<Trabajo> & { fecha: number } {
  if (typeof valor !== 'object' || valor === null) return false;
  const calculo = valor as Partial<CalculoGuardado>;
  return typeof calculo.id === 'string'
    && typeof calculo.pruebaNombre === 'string' && typeof calculo.lanaNombre === 'string'
    && typeof calculo.fecha === 'number' && Number.isFinite(new Date(calculo.fecha).getTime())
    && esRegistroNumerico(calculo.datos, ['puntos', 'gramosOvillo', 'precioOvillo', 'tarifaHora', 'margenLana', 'porcentajeGanancia'])
    && esRegistroNumerico(calculo.resultado, [
      'area', 'horas', 'gramosBase', 'gramosExtra', 'gramos', 'ovillos', 'costoMaterial',
      'manoDeObra', 'subtotal', 'ganancia', 'precioJusto',
    ]);
}

function leerGuardados(almacen: AlmacenDatos): CalculoGuardado[] {
  const texto = almacen.getItem(claveHistorial);
  const datos: unknown = texto === null ? [] : JSON.parse(texto);
  if (!Array.isArray(datos)) return [];
  return datos.filter(esGuardado).map((trabajo) => ({
    ...trabajo,
    nombreTrabajo: typeof trabajo.nombreTrabajo === 'string' && trabajo.nombreTrabajo.trim()
      ? trabajo.nombreTrabajo : trabajo.lanaNombre,
    horasReales: typeof trabajo.horasReales === 'number' && Number.isFinite(trabajo.horasReales) && trabajo.horasReales >= 0
      ? trabajo.horasReales : undefined,
  }));
}

export function leerHistorial(almacen: AlmacenDatos = localStorage) {
  try {
    return leerGuardados(almacen);
  } catch {
    return [];
  }
}

export function guardarCalculo(calculo: Estimacion, nombreTrabajo: string, almacen: AlmacenDatos) {
  const anteriores = leerGuardados(almacen);
  if (anteriores.some(({ id }) => id === calculo.id)) return anteriores;
  const historial = [{ ...calculo, nombreTrabajo: nombreTrabajo.trim() || calculo.lanaNombre, fecha: Date.now() }, ...anteriores];
  almacen.setItem(claveHistorial, JSON.stringify(historial));
  return historial;
}
export function actualizarTrabajo(id: string, cambios: Trabajo, almacen: AlmacenDatos) {
  const anteriores = leerGuardados(almacen);
  if (!anteriores.some((trabajo) => trabajo.id === id)) throw new Error('El trabajo ya no está guardado.');
  const historial = anteriores.map((trabajo) => trabajo.id === id ? { ...trabajo, ...cambios } : trabajo);
  almacen.setItem(claveHistorial, JSON.stringify(historial));
  return historial;
}
