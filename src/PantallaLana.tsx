import { useState } from 'react';
import type { FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { calcularCostoPorGramo } from './calculos';
import { Campo, convertirNumero, numero, pesos, pesosPorGramo } from './formulario';
import { borrarLana, editarLana } from './lanas';
import type { LanaGuardada } from './lanas';

interface Props {
  lanas: LanaGuardada[];
  cambiarLanas: (lanas: LanaGuardada[]) => void;
}

export function PantallaLana({ lanas, cambiarLanas }: Props) {
  const [idEdicion, elegirEdicion] = useState<string>();
  const [nombre, cambiarNombre] = useState('');
  const [peso, cambiarPeso] = useState('');
  const [precio, cambiarPrecio] = useState('');
  const [confirmarBorrado, cambiarConfirmacion] = useState(false);
  const [error, ponerError] = useState('');
  const [aviso, ponerAviso] = useState('');
  const lana = lanas.find(({ id }) => id === idEdicion);
  const gramosOvillo = convertirNumero(peso);
  const precioOvillo = convertirNumero(precio);
  const pesoValido = Number.isFinite(gramosOvillo) && gramosOvillo > 0;
  const precioValido = Number.isFinite(precioOvillo) && precioOvillo >= 0;
  const costo = pesoValido && precioValido ? calcularCostoPorGramo(gramosOvillo, precioOvillo) : NaN;

  function editar(guardada?: LanaGuardada) {
    elegirEdicion(guardada?.id);
    cambiarNombre(guardada?.nombre ?? '');
    cambiarPeso(guardada ? String(guardada.gramosOvillo).replace('.', ',') : '');
    cambiarPrecio(guardada ? String(guardada.precioOvillo).replace('.', ',') : '');
    cambiarConfirmacion(false);
    ponerError('');
    ponerAviso('');
    document.getElementById('editor-lana')?.scrollIntoView({ block: 'nearest' });
  }

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    ponerAviso('');
    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) return ponerError('Escribe un nombre para tu lana.');
    if (!pesoValido) return ponerError('Escribe el peso de un ovillo completo, mayor que cero.');
    if (!precioValido || !Number.isFinite(costo)) return ponerError('Escribe un costo válido en pesos colombianos.');
    try {
      const guardado = editarLana({ nombre: nombreLimpio, gramosOvillo, precioOvillo }, idEdicion);
      cambiarLanas(guardado.lanas);
      elegirEdicion(guardado.lana.id);
      cambiarNombre(nombreLimpio);
      cambiarConfirmacion(false);
      ponerError('');
      ponerAviso('Lana guardada en este dispositivo.');
    } catch {
      ponerError('No pudimos guardar la lana. Inténtalo de nuevo.');
    }
  }

  function borrar(id: string) {
    try {
      cambiarLanas(borrarLana(id));
      editar();
      ponerAviso('Lana borrada.');
    } catch {
      ponerError('No pudimos borrar la lana. Inténtalo de nuevo.');
    }
  }

  return (
    <>
      <section className="intro">
        <h1>Lana</h1>
        <p>Guarda el peso y el costo de tus ovillos para usarlos en la Calculadora.</p>
      </section>
      <div className="columnas">
        <section id="editor-lana" className="panel" aria-labelledby="titulo-lana">
          <div className="encabezado-panel">
            <h2 id="titulo-lana">{lana ? 'Editar lana' : 'Nueva lana'}</h2>
            {lana && <button className="boton-secundario" type="button" onClick={() => editar()}>
              <Plus size={18} aria-hidden="true" /> Nueva lana
            </button>}
          </div>
          <form noValidate onSubmit={guardar}
            onChange={() => { ponerError(''); ponerAviso(''); }}>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              <div className="col-span-2">
                <Campo nombre="nombre" etiqueta="Nombre de la lana" ejemplo="Algodón crudo"
                  texto={nombre} alCambiar={cambiarNombre} alfanumerico />
              </div>
              <Campo nombre="peso" etiqueta="Peso del ovillo completo" unidad="g" ejemplo="100"
                texto={peso} alCambiar={cambiarPeso} />
              <Campo nombre="precio" etiqueta="Costo del ovillo" unidad="COP" ejemplo="12000"
                texto={precio} alCambiar={cambiarPrecio} />
            </div>
            {Number.isFinite(costo) && <p className="costo-por-gramo" aria-live="polite">
              <span>Costo por gramo</span><strong>{pesosPorGramo.format(costo)} / g</strong>
            </p>}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="boton" type="submit">
              <Check size={20} aria-hidden="true" /> {lana ? 'Guardar cambios' : 'Guardar lana'}
            </button>
          </form>
          {aviso && <p className="confirmacion" role="status">{aviso}</p>}
          {lana && (confirmarBorrado ? (
            <div className="confirmar-borrado acciones-lana" role="group" aria-label="Confirmar borrado de lana">
              <p>¿Quieres borrar «{lana.nombre}»?</p>
              <div className="acciones-prueba">
                <button className="boton-secundario" type="button" onClick={() => cambiarConfirmacion(false)}>Cancelar</button>
                <button className="boton-secundario boton-borrar" type="button" onClick={() => borrar(lana.id)}>
                  Sí, borrar lana
                </button>
              </div>
            </div>
          ) : (
            <button className="boton-secundario boton-borrar acciones-lana" type="button"
              onClick={() => cambiarConfirmacion(true)}>
              <Trash2 size={16} aria-hidden="true" /> Borrar lana
            </button>
          ))}
        </section>
        <section className="panel biblioteca">
          <h2>Lanas guardadas</h2>
          {lanas.length ? (
            <ul>
              {lanas.map((guardada) => (
                <li key={guardada.id}>
                  <button className="prueba-guardada" type="button" aria-pressed={guardada.id === idEdicion}
                    onClick={() => editar(guardada)}>
                    <strong>{guardada.nombre}</strong>
                    <span>{numero.format(guardada.gramosOvillo)} g · {pesos.format(guardada.precioOvillo)} por ovillo</span>
                    <span>{pesosPorGramo.format(calcularCostoPorGramo(guardada.gramosOvillo, guardada.precioOvillo))} por gramo</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p>Tus lanas aparecerán aquí cuando las guardes.</p>}
        </section>
      </div>
    </>
  );
}