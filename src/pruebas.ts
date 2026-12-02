import { esPrueba, tiempoEnSegundos } from './calculos';
import type { Prueba } from './calculos';

export interface DatosPrueba {
  nombre: string;
  tipoPunto: string;
  tipoLana: string;
  crochetMm: number | null;
}

export type PruebaGuardada = Prueba & DatosPrueba & { id: string };

export interface BibliotecaPruebas {
  pruebas: PruebaGuardada[];
  predeterminadaId: string | null;
}

const clave = 'crochetera.pruebas';

function leerJson(claveDatos: string): unknown {
  const texto = localStorage.getItem(claveDatos);
  try {
    return texto === null ? null : JSON.parse(texto);
  } catch {
    return null;
  }
}

function normalizarPrueba(valor: unknown): PruebaGuardada | undefined {
  if (typeof valor !== 'object' || valor === null) return;
  const datos = valor as Record<string, unknown>;
  if (typeof datos.id !== 'string' || typeof datos.nombre !== 'string' || !datos.nombre.trim()) return;
  const medidas = esPrueba(datos) ? datos : {
    ancho: datos.ancho,
    alto: datos.alto,
    gramos: datos.gramos,
    puntosTotales: datos.puntos,
    duracionSegundos: typeof datos.minutos === 'number' ? tiempoEnSegundos(datos.minutos, 0) : null,
  };
  if (!esPrueba(medidas)) return;
  return {
    ...medidas,
    id: datos.id,
    nombre: datos.nombre,
    tipoPunto: typeof datos.tipoPunto === 'string' ? datos.tipoPunto : '',
    tipoLana: typeof datos.tipoLana === 'string' ? datos.tipoLana : '',
    crochetMm: typeof datos.crochetMm === 'number' && Number.isFinite(datos.crochetMm) && datos.crochetMm > 0
      ? datos.crochetMm : null,
  };
}

function normalizarLista(datos: unknown[]) {
  return datos.map(normalizarPrueba).filter((prueba) => prueba !== undefined);
}

function leerBiblioteca(): BibliotecaPruebas {
  const datos = leerJson(clave);
  if (Array.isArray(datos)) return { pruebas: normalizarLista(datos), predeterminadaId: null };
  if (datos && typeof datos === 'object' && 'pruebas' in datos && Array.isArray(datos.pruebas)) {
    const pruebas = normalizarLista(datos.pruebas);
    const id = 'predeterminadaId' in datos ? datos.predeterminadaId : null;
    return { pruebas, predeterminadaId: pruebas.find((prueba) => prueba.id === id)?.id ?? null };
  }

  const anterior = leerJson('crochetera.prueba');
  const pruebas = anterior && typeof anterior === 'object'
    ? normalizarLista([{ ...anterior, id: 'anterior', nombre: 'Mi primera prueba' }])
    : [];
  return { pruebas, predeterminadaId: null };
}

export function leerPruebas(): BibliotecaPruebas {
  try {
    return leerBiblioteca();
  } catch {
    return { pruebas: [], predeterminadaId: null };
  }
}

function actualizarBiblioteca(cambiar: (actual: BibliotecaPruebas) => BibliotecaPruebas) {
  const actualizada = cambiar(leerBiblioteca());
  localStorage.setItem(clave, JSON.stringify(actualizada));
  return actualizada;
}

export function guardarPrueba(datos: Prueba & DatosPrueba, id?: string) {
  const prueba = { ...datos, id: id ?? crypto.getRandomValues(new Uint32Array(4)).join('-') };
  const biblioteca = actualizarBiblioteca((actual) => ({
    ...actual,
    pruebas: actual.pruebas.some((guardada) => guardada.id === prueba.id)
      ? actual.pruebas.map((guardada) => guardada.id === prueba.id ? prueba : guardada)
      : [prueba, ...actual.pruebas],
  }));
  return { biblioteca, prueba };
}

export function marcarPredeterminada(id: string) {
  return actualizarBiblioteca((actual) => ({
    ...actual,
    predeterminadaId: actual.pruebas.some((prueba) => prueba.id === id) ? id : actual.predeterminadaId,
  }));
}

export function borrarPrueba(id: string) {
  return actualizarBiblioteca((actual) => ({
    pruebas: actual.pruebas.filter((prueba) => prueba.id !== id),
    predeterminadaId: actual.predeterminadaId === id ? null : actual.predeterminadaId,
  }));
}