export type AlmacenDatos = Pick<Storage, 'getItem' | 'setItem'>;
export type OperacionDatos<T> = (almacen: AlmacenDatos) => T;
export type EjecutarDatos = <T>(operacion: OperacionDatos<T>) => Promise<T>;

export interface AccesoFotos {
  leer(id: string): Promise<Blob | undefined>;
  guardar(id: string, foto: Blob): Promise<void>;
  borrar(id: string): Promise<void>;
}

export function almacenEnMemoria(registros: Record<string, string>): AlmacenDatos {
  return {
    getItem: (clave) => Object.hasOwn(registros, clave) ? registros[clave] : null,
    setItem: (clave, valor) => { registros[clave] = valor; },
  };
}

export function crearId() {
  return crypto.getRandomValues(new Uint32Array(4)).join('-');
}