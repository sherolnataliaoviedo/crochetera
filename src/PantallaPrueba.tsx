import { useState } from 'react';
import type { EjecutarDatos } from './almacenDatos';
import { Plus, RotateCcw, Star, Trash2 } from 'lucide-react';
import { totalDePuntos } from './calculos';
import type { Prueba } from './calculos';
import { EditorPrueba } from './EditorPrueba';
import { numero } from './formulario';
import { borrarPrueba, guardarPrueba, marcarPredeterminada } from './pruebas';
import type { BibliotecaPruebas, DatosPrueba } from './pruebas';

interface Props {
  biblioteca: BibliotecaPruebas;
  ejecutar: EjecutarDatos;
  enLaNube: boolean;
}

export function PantallaPrueba({ biblioteca, ejecutar, enLaNube }: Props) {
  const [idEdicion, elegirEdicion] = useState<string>();
  const [rehacer, cambiarRehacer] = useState(false);
  const [confirmarBorrado, cambiarConfirmacion] = useState(false);
  const [aviso, ponerAviso] = useState('');
  const [ocupada, indicarOcupada] = useState(false);
  const [error, ponerError] = useState('');
  const { pruebas, predeterminadaId } = biblioteca;
  const prueba = pruebas.find(({ id }) => id === idEdicion);
  const predeterminada = !!prueba && predeterminadaId === prueba.id;

  function abrir(id?: string, nuevaMedicion = false) {
    elegirEdicion(id);
    cambiarRehacer(nuevaMedicion);
    cambiarConfirmacion(false);
    ponerAviso('');
    ponerError('');
    document.getElementById('editor-prueba')?.scrollIntoView({ block: 'nearest' });
  }

  async function guardar(datos: Prueba & DatosPrueba) {
    indicarOcupada(true);
    try {
      const guardado = await ejecutar((almacen) => guardarPrueba(datos, prueba?.id, almacen));
      elegirEdicion(guardado.prueba.id);
      cambiarRehacer(false);
      cambiarConfirmacion(false);
      ponerError('');
      ponerAviso(enLaNube ? 'Prueba guardada en tu cuenta.' : 'Prueba guardada en este dispositivo.');
    } finally {
      indicarOcupada(false);
    }
  }

  async function usarPorDefecto(id: string) {
    indicarOcupada(true);
    try {
      await ejecutar((almacen) => marcarPredeterminada(id, almacen));
      ponerError('');
      ponerAviso('La Calculadora usará esta prueba por defecto.');
    } catch {
      ponerError('No pudimos cambiar tu prueba predeterminada. Inténtalo de nuevo.');
    } finally {
      indicarOcupada(false);
    }
  }

  async function borrar(id: string) {
    indicarOcupada(true);
    try {
      await ejecutar((almacen) => borrarPrueba(id, almacen));
      abrir();
      ponerAviso('Prueba borrada.');
    } catch {
      ponerError('No pudimos borrar la prueba. Inténtalo de nuevo.');
    } finally {
      indicarOcupada(false);
    }
  }

  return (
    <>
      <section className="intro con-muestra">
        <div>
          <h1>Prueba de tejido</h1>
          <p>Mide, pesa y toma el tiempo de un cuadro de muestra para calcular tus próximos tejidos.</p>
        </div>
        <div className="muestra-ilustrada" aria-hidden="true"><span /></div>
      </section>
      <div className="columnas">
        <section id="editor-prueba" className="panel lateral" aria-labelledby="titulo-editor">
          <div className="cabecera-editor">
            <div className="encabezado-panel">
              <h2 id="titulo-editor">{rehacer ? 'Rehacer prueba' : prueba ? 'Editar prueba' : 'Nueva prueba'}</h2>
              {prueba && <button className="boton-secundario" type="button" disabled={ocupada} onClick={() => abrir()}>
                <Plus size={18} aria-hidden="true" /> Nueva prueba
              </button>}
            </div>
            {prueba && (rehacer ? (
              <div className="acciones-prueba">
                <p className="nota-prueba">La prueba guardada se actualizará cuando guardes la nueva medición.</p>
                <button className="boton-secundario" type="button" disabled={ocupada} onClick={() => abrir(prueba.id)}>Cancelar</button>
              </div>
            ) : (
              <div className="acciones-prueba">
                {predeterminada ? <span className="etiqueta-predeterminada"><Star size={16} aria-hidden="true" /> Por defecto</span>
                  : <button className="boton-secundario" type="button" disabled={ocupada} onClick={() => void usarPorDefecto(prueba.id)}>
                    <Star size={16} aria-hidden="true" /> Usar por defecto
                  </button>}
                <button className="boton-secundario" type="button" disabled={ocupada} onClick={() => abrir(prueba.id, true)}>
                  <RotateCcw size={16} aria-hidden="true" /> Rehacer
                </button>
                <button className="boton-secundario boton-borrar" type="button" disabled={ocupada} onClick={() => cambiarConfirmacion(true)}>
                  <Trash2 size={16} aria-hidden="true" /> Borrar
                </button>
              </div>
            ))}
          </div>
          {confirmarBorrado && prueba && <div className="confirmar-borrado" role="group" aria-label="Confirmar borrado">
            <p>¿Quieres borrar «{prueba.nombre}»?</p>
            <div className="acciones-prueba">
              <button className="boton-secundario" type="button" disabled={ocupada} onClick={() => cambiarConfirmacion(false)}>Cancelar</button>
              <button className="boton-secundario boton-borrar" type="button" disabled={ocupada} onClick={() => void borrar(prueba.id)}>Sí, borrar prueba</button>
            </div>
          </div>}
          {error && <p className="error" role="alert">{error}</p>}
          {aviso && <p className="confirmacion" role="status">{aviso}</p>}
          <EditorPrueba key={(prueba?.id ?? 'nueva') + (rehacer ? '-rehacer' : '')}
            prueba={prueba} rehacer={rehacer} guardar={guardar} ocupada={ocupada}
            limpiarAviso={() => ponerAviso('')} />
        </section>
        <section className="panel biblioteca">
          <h2>Pruebas guardadas</h2>
          {pruebas.length ? (
            <ul>
              {pruebas.map((guardada) => (
                <li key={guardada.id}>
                  <button className="prueba-guardada" type="button" disabled={ocupada} aria-pressed={guardada.id === idEdicion}
                    onClick={() => abrir(guardada.id)}>
                    <strong>{guardada.nombre}</strong>
                    {guardada.id === predeterminadaId && <span className="etiqueta-predeterminada">Por defecto</span>}
                    <span>{numero.format(totalDePuntos(guardada))} puntos · {numero.format(guardada.gramos)} g</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p>Tus pruebas aparecerán aquí cuando las guardes.</p>}
        </section>
      </div>
    </>
  );
}