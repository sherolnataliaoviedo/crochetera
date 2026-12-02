import { almacenEnMemoria, crearId } from './almacenDatos';
import type { OperacionDatos } from './almacenDatos';
import { supabase } from './supabase';

export interface DatosNube {
  registros: Record<string, string>;
  fotos: Record<string, string>;
  importaciones: string[];
}

export interface PerfilNube {
  revision: number | null;
  datos: DatosNube;
}

const tabla = 'crochetera_perfiles';
const carpetaFotos = 'crochetera-fotos';

function cliente() {
  if (!supabase) throw new Error('La nube requiere configurar Supabase.');
  return supabase;
}

function mapaDeTextos(valor: unknown) {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return {};
  return Object.fromEntries(Object.entries(valor).filter((par): par is [string, string] => typeof par[1] === 'string'));
}

export async function leerPerfil(id: string): Promise<PerfilNube> {
  const { data, error } = await cliente().from(tabla).select('revision, datos').eq('usuaria_id', id).maybeSingle();
  if (error) throw error;
  const datos: Partial<DatosNube> | undefined = data?.datos;
  return {
    revision: data?.revision ?? null,
    datos: {
      registros: mapaDeTextos(datos?.registros),
      fotos: mapaDeTextos(datos?.fotos),
      importaciones: Array.isArray(datos?.importaciones) ? datos.importaciones.filter((valor) => typeof valor === 'string') : [],
    },
  };
}

export async function cambiarPerfil<T>(id: string, operar: (datos: DatosNube) => T) {
  const supabaseActivo = cliente();
  for (let intento = 0; intento < 5; intento++) {
    const perfil = await leerPerfil(id);
    const respuesta = operar(perfil.datos);
    const revision = (perfil.revision ?? -1) + 1;
    const cambio = perfil.revision === null
      ? supabaseActivo.from(tabla).insert({ usuaria_id: id, revision, datos: perfil.datos })
      : supabaseActivo.from(tabla).update({ revision, datos: perfil.datos })
        .eq('usuaria_id', id).eq('revision', perfil.revision);
    const { data, error } = await cambio.select('revision').maybeSingle();

    if (error?.code === '23505' && perfil.revision === null) continue;
    if (error) throw error;
    if (data) return { perfil: { revision, datos: perfil.datos }, respuesta };
  }
  throw new Error('Hubo varios cambios al mismo tiempo. Inténtalo de nuevo.');
}

export function cambiarRegistros<T>(id: string, operacion: OperacionDatos<T>) {
  return cambiarPerfil(id, (datos) => operacion(almacenEnMemoria(datos.registros)));
}

export async function subirFoto(id: string, foto: Blob, nombre = crearId()) {
  const ruta = id + '/' + nombre + '.jpg';
  const { error } = await cliente().storage.from(carpetaFotos)
    .upload(ruta, foto, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return ruta;
}

export async function descargarFoto(id: string, ruta: string) {
  if (!ruta.startsWith(id + '/')) throw new Error('La foto no pertenece a esta cuenta.');
  const { data, error } = await cliente().storage.from(carpetaFotos).download(ruta);
  if (error) throw error;
  return data;
}

export async function eliminarFotoRemota(id: string, ruta: string) {
  if (!ruta.startsWith(id + '/')) return;
  const { error } = await cliente().storage.from(carpetaFotos).remove([ruta]);
  if (error) throw error;
}