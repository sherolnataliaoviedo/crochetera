import { crearId } from './almacenDatos';
import type { AccesoFotos, AlmacenDatos } from './almacenDatos';
import { borrarFoto, guardarFoto, leerFoto } from './fotosTrabajos';

const claveEspacio = 'crochetera.espacio-local';
const claveOrigenInicial = 'crochetera.origen-importacion';

export function espacioLocal() {
  let id: string | null;
  try { id = localStorage.getItem(claveEspacio); } catch { id = null; }
  const clave = (nombre: string) => id ? 'crochetera.local.' + id + '.' + nombre : nombre;
  const claveFoto = (trabajo: string) => id ? id + ':' + trabajo : trabajo;
  const almacen: AlmacenDatos = {
    getItem: (nombre) => localStorage.getItem(clave(nombre)),
    setItem: (nombre, valor) => localStorage.setItem(clave(nombre), valor),
  };
  const fotos: AccesoFotos = {
    leer: (trabajo) => leerFoto(claveFoto(trabajo)),
    guardar: (trabajo, foto) => guardarFoto(claveFoto(trabajo), foto),
    borrar: (trabajo) => borrarFoto(claveFoto(trabajo)),
  };

  return {
    almacen,
    fotos,
    origen(): string {
      if (id) return id;
      const existente = localStorage.getItem(claveOrigenInicial);
      if (existente) return existente;
      const original = crearId();
      localStorage.setItem(claveOrigenInicial, original);
      return original;
    },
    archivar() {
      // Conserva los originales y abre un espacio separado para futuros datos sin cuenta.
      if (localStorage.getItem(claveEspacio) === id) localStorage.setItem(claveEspacio, crearId());
    },
  };
}

export type EspacioLocal = ReturnType<typeof espacioLocal>;