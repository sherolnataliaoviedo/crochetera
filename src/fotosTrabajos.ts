const almacen = 'fotos';

function abrirFotos(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const solicitud = indexedDB.open('crochetera-trabajos', 1);
    solicitud.onupgradeneeded = () => solicitud.result.createObjectStore(almacen);
    solicitud.onsuccess = () => resolve(solicitud.result);
    solicitud.onerror = () => reject(solicitud.error);
  });
}

async function consultarFotos<T>(modo: IDBTransactionMode, operar: (fotos: IDBObjectStore) => IDBRequest<T>) {
  const db = await abrirFotos();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaccion = db.transaction(almacen, modo);
      const solicitud = operar(transaccion.objectStore(almacen));
      transaccion.oncomplete = () => resolve(solicitud.result);
      transaccion.onabort = () => reject(transaccion.error ?? solicitud.error);
    });
  } finally {
    db.close();
  }
}

export async function leerFoto(id: string): Promise<Blob | undefined> {
  const foto: unknown = await consultarFotos('readonly', (fotos) => fotos.get(id));
  return foto instanceof Blob ? foto : undefined;
}

export async function guardarFoto(id: string, foto: Blob) {
  await consultarFotos('readwrite', (fotos) => fotos.put(foto, id));
}

export async function borrarFoto(id: string) {
  await consultarFotos('readwrite', (fotos) => fotos.delete(id));
}

export async function prepararFoto(archivo: File): Promise<Blob> {
  if (archivo.type === 'image/svg+xml') throw new Error('Elige una foto JPG, PNG o WebP.');
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    const escala = Math.min(1, 960 / Math.max(imagen.naturalWidth, imagen.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
    canvas.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
    const dibujo = canvas.getContext('2d');
    if (!dibujo) throw new Error('No se pudo preparar la imagen.');
    dibujo.fillStyle = '#fff';
    dibujo.fillRect(0, 0, canvas.width, canvas.height);
    dibujo.drawImage(imagen, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((foto) => {
        if (foto) resolve(foto);
        else reject(new Error('No se pudo preparar la imagen.'));
      }, 'image/jpeg', 0.82);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}