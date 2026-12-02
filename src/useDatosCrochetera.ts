import { useCallback, useEffect, useMemo, useState } from 'react';
import { almacenEnMemoria } from './almacenDatos';
import type { AccesoFotos, EjecutarDatos, OperacionDatos } from './almacenDatos';
import { cambiarPerfil, cambiarRegistros, descargarFoto, eliminarFotoRemota, leerPerfil, subirFoto } from './datosNube';
import type { PerfilNube } from './datosNube';
import { espacioLocal } from './espacioLocal';
import { importarDatos, leerPanel } from './importarDatos';

const datosVacios = () => leerPanel(almacenEnMemoria({}));

export function useDatosCrochetera(usuariaId?: string) {
  const [espacio] = useState(espacioLocal);
  const [local, actualizarLocal] = useState(() => usuariaId ? undefined : leerPanel(espacio.almacen));
  const [perfil, actualizarPerfil] = useState<PerfilNube>();
  const [cargando, indicarCarga] = useState(!!usuariaId);
  const [errorNube, indicarError] = useState(false);
  const [origen] = useState(() => {
    if (!usuariaId) return;
    try {
      const { biblioteca, lanas, historial } = leerPanel(espacio.almacen);
      return biblioteca.pruebas.length || lanas.length || historial.length ? espacio.origen() : undefined;
    } catch { return undefined; }
  });

  const aceptarPerfil = useCallback((nuevo: PerfilNube) => {
    actualizarPerfil((anterior) => (anterior?.revision ?? -1) > (nuevo.revision ?? -1) ? anterior : nuevo);
    indicarError(false);
  }, []);

  const recargar = useCallback(async () => {
    if (!usuariaId) return;
    try {
      aceptarPerfil(await leerPerfil(usuariaId));
    } catch {
      indicarError(true);
    } finally {
      indicarCarga(false);
    }
  }, [aceptarPerfil, usuariaId]);

  useEffect(() => {
    if (!usuariaId) return;
    void recargar();
    const actualizar = () => { void recargar(); };
    window.addEventListener('focus', actualizar);
    window.addEventListener('online', actualizar);
    return () => {
      window.removeEventListener('focus', actualizar);
      window.removeEventListener('online', actualizar);
    };
  }, [recargar, usuariaId]);

  const ejecutar: EjecutarDatos = useCallback(async <T,>(operacion: OperacionDatos<T>) => {
    if (!usuariaId) {
      const respuesta = operacion(espacio.almacen);
      actualizarLocal(leerPanel(espacio.almacen));
      return respuesta;
    }
    const cambio = await cambiarRegistros(usuariaId, operacion);
    aceptarPerfil(cambio.perfil);
    return cambio.respuesta;
  }, [aceptarPerfil, espacio, usuariaId]);

  const accesosFotos: AccesoFotos = useMemo(() => {
    if (!usuariaId) return espacio.fotos;
    const caminos = perfil?.datos.fotos ?? {};
    return {
      async leer(id) {
        const ruta = Object.hasOwn(caminos, id) ? caminos[id] : undefined;
        return ruta ? descargarFoto(usuariaId, ruta) : undefined;
      },
      async guardar(id, foto) {
        const ruta = await subirFoto(usuariaId, foto);
        const guardado = await cambiarPerfil(usuariaId, (datos) => {
          const anterior = datos.fotos[id];
          datos.fotos[id] = ruta;
          return anterior;
        });
        aceptarPerfil(guardado.perfil);
        if (guardado.respuesta) await eliminarFotoRemota(usuariaId, guardado.respuesta).catch(() => {});
      },
      async borrar(id) {
        const guardado = await cambiarPerfil(usuariaId, (datos) => {
          const anterior = datos.fotos[id];
          delete datos.fotos[id];
          return anterior;
        });
        aceptarPerfil(guardado.perfil);
        if (guardado.respuesta) await eliminarFotoRemota(usuariaId, guardado.respuesta).catch(() => {});
      },
    };
  }, [aceptarPerfil, espacio, perfil?.datos.fotos, usuariaId]);

  async function migrar() {
    if (!usuariaId || !origen) return;
    const actualizado = await importarDatos(usuariaId, origen, espacio);
    aceptarPerfil(actualizado);
    espacio.archivar();
  }

  const panel = useMemo(() => perfil
    ? leerPanel(almacenEnMemoria(perfil.datos.registros))
    : local ?? datosVacios(), [local, perfil]);
  const pendienteMigrar = !!(perfil && origen && !perfil.datos.importaciones.includes(origen));
  return { panel, ejecutar, accesosFotos, recargar, migrar, pendienteMigrar, cargando, errorNube, perfilDisponible: !!perfil };
}