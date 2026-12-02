import { almacenEnMemoria } from './almacenDatos';
import type { AlmacenDatos } from './almacenDatos';
import { cambiarPerfil, eliminarFotoRemota, leerPerfil, subirFoto } from './datosNube';
import type { DatosNube } from './datosNube';
import type { EspacioLocal } from './espacioLocal';
import { claveHistorial, leerHistorial } from './historial';
import { claveLanas, leerLanas } from './lanas';
import { clavePruebas, leerPruebas } from './pruebas';

export function leerPanel(almacen: AlmacenDatos = localStorage) {
  return { biblioteca: leerPruebas(almacen), lanas: leerLanas(almacen), historial: leerHistorial(almacen) };
}

function anexar<T extends { id: string }>(remotos: T[], locales: T[], origen: string) {
  const usados = new Set(remotos.map(({ id }) => id));
  const equivalencias = new Map<string, string>();
  const copias = locales.map((item) => {
    let id = item.id;
    while (usados.has(id)) id = origen + '-' + id;
    usados.add(id);
    equivalencias.set(item.id, id);
    return { ...item, id };
  });
  return { lista: [...remotos, ...copias], equivalencias };
}

function combinar(
  destino: DatosNube, local: ReturnType<typeof leerPanel>, origen: string, fotos: Map<string, string>,
) {
  if (destino.importaciones.includes(origen)) return false;
  const almacen = almacenEnMemoria(destino.registros);
  const actual = leerPanel(almacen);
  const pruebas = anexar(actual.biblioteca.pruebas, local.biblioteca.pruebas, origen);
  const idLocal = local.biblioteca.predeterminadaId;
  almacen.setItem(clavePruebas, JSON.stringify({
    pruebas: pruebas.lista,
    predeterminadaId: actual.biblioteca.predeterminadaId ?? (idLocal ? pruebas.equivalencias.get(idLocal) ?? null : null),
  }));
  almacen.setItem(claveLanas, JSON.stringify(anexar(actual.lanas, local.lanas, origen).lista));
  const historial = anexar(actual.historial, local.historial, origen);
  almacen.setItem(claveHistorial, JSON.stringify(historial.lista.sort((a, b) => b.fecha - a.fecha)));
  for (const [id, ruta] of fotos) {
    const copia = historial.equivalencias.get(id);
    if (copia) destino.fotos[copia] = ruta;
  }
  destino.importaciones.push(origen);
  return true;
}

export async function importarDatos(id: string, origen: string, local: EspacioLocal) {
  const perfil = await leerPerfil(id);
  if (perfil.datos.importaciones.includes(origen)) return perfil;
  const locales = leerPanel(local.almacen);
  const fotos = new Map<string, string>();
  try {
    for (const trabajo of locales.historial) {
      const foto = await local.fotos.leer(trabajo.id);
      if (foto) fotos.set(trabajo.id, await subirFoto(id, foto));
    }
  } catch (error) {
    await Promise.allSettled([...fotos.values()].map((ruta) => eliminarFotoRemota(id, ruta)));
    throw error;
  }
  const guardado = await cambiarPerfil(id, (destino) => combinar(destino, locales, origen, fotos));
  if (!guardado.respuesta) {
    await Promise.allSettled([...fotos.values()].map((ruta) => eliminarFotoRemota(id, ruta)));
  }
  return guardado.perfil;
}