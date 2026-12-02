import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Camera, ChevronDown, ImagePlus, Save, Trash2 } from 'lucide-react';
import { diferenciaDeHoras } from './calculos';
import { DetalleCalculo, precioEstimado } from './DetalleCalculo';
import { prepararFoto } from './fotosTrabajos';
import type { AccesoFotos } from './almacenDatos';
import { Campo, convertirNumero, numero } from './formulario';
import type { CalculoGuardado, Trabajo } from './historial';

const fechaCorta = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

interface Props {
  historial: CalculoGuardado[];
  actualizar: (id: string, cambios: Trabajo) => Promise<void>;
  fotos: AccesoFotos;
}

function FichaTrabajo({ trabajo, abierta, actualizar, fotos }: {
  trabajo: CalculoGuardado;
  abierta: boolean;
  actualizar: Props['actualizar'];
  fotos: AccesoFotos;
}) {
  const { id, nombreTrabajo, horasReales, resultado } = trabajo;
  const [nombre, cambiarNombre] = useState(nombreTrabajo);
  const [horas, cambiarHoras] = useState(horasReales === undefined ? '' : String(horasReales).replace('.', ','));
  const [guardando, indicarGuardando] = useState(false);
  const [aviso, ponerAviso] = useState('');
  const [error, ponerError] = useState('');
  const [foto, ponerFoto] = useState<Blob>();
  const [url, ponerUrl] = useState<string>();
  const [fotoOcupada, cambiarFotoOcupada] = useState(true);
  const [avisoFoto, ponerAvisoFoto] = useState('');
  const [errorFoto, ponerErrorFoto] = useState('');

  useEffect(() => {
    let activa = true;
    void fotos.leer(id).then((guardada) => {
      if (activa) ponerFoto(guardada);
    }).catch(() => {
      if (activa) ponerErrorFoto('No pudimos abrir la foto guardada.');
    }).finally(() => {
      if (activa) cambiarFotoOcupada(false);
    });
    return () => { activa = false; };
  }, [fotos, id]);

  useEffect(() => {
    const direccion = foto && URL.createObjectURL(foto);
    ponerUrl(direccion);
    return () => { if (direccion) URL.revokeObjectURL(direccion); };
  }, [foto]);

  async function guardarDatos(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (guardando) return;
    ponerAviso('');
    ponerError('');
    const nombreLimpio = nombre.trim();
    const tiempo = horas.trim() ? convertirNumero(horas) : undefined;
    if (!nombreLimpio) return ponerError('Escribe un nombre para el trabajo.');
    if (tiempo !== undefined && (!Number.isFinite(tiempo) || tiempo < 0)) {
      return ponerError('Escribe las horas reales como un número mayor o igual a cero. Puedes usar decimales, como 4,5.');
    }

    indicarGuardando(true);
    try {
      await actualizar(id, { nombreTrabajo: nombreLimpio, horasReales: tiempo });
      cambiarNombre(nombreLimpio);
      ponerAviso('Trabajo actualizado.');
    } catch {
      ponerError('No pudimos guardar los cambios. Inténtalo de nuevo.');
    } finally {
      indicarGuardando(false);
    }
  }

  async function cambiarFoto(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.currentTarget.files?.[0];
    evento.currentTarget.value = '';
    if (!archivo) return;
    cambiarFotoOcupada(true);
    ponerAvisoFoto('');
    ponerErrorFoto('');
    try {
      const preparada = await prepararFoto(archivo);
      await fotos.guardar(id, preparada);
      ponerFoto(preparada);
      ponerAvisoFoto('Foto guardada.');
    } catch {
      ponerErrorFoto('No pudimos guardar esa foto. Revisa la conexión si usas tu cuenta y elige una imagen JPG o PNG.');
    } finally {
      cambiarFotoOcupada(false);
    }
  }

  async function quitarFoto() {
    cambiarFotoOcupada(true);
    ponerAvisoFoto('');
    ponerErrorFoto('');
    try {
      await fotos.borrar(id);
      ponerFoto(undefined);
      ponerAvisoFoto('Foto retirada.');
    } catch {
      ponerErrorFoto('No pudimos quitar la foto. Inténtalo de nuevo.');
    } finally {
      cambiarFotoOcupada(false);
    }
  }

  const diferencia = horasReales === undefined ? undefined : diferenciaDeHoras(resultado.horas, horasReales);
  const textoDiferencia = diferencia === undefined ? 'Pendiente de registrar'
    : diferencia === 0 ? 'Igual a lo estimado'
    : numero.format(Math.abs(diferencia)) + (diferencia > 0 ? ' h más' : ' h menos');

  return (
    <li className="panel ficha-calculo">
      <details open={abierta}>
        <summary className="resumen-trabajo">
          <span className="miniatura-trabajo">
            {url ? <img src={url} alt="" loading="lazy" /> : <Camera size={21} aria-hidden="true" />}
          </span>
          <span className="datos-ficha">
            <strong>{nombreTrabajo}</strong>
            <span>{numero.format(trabajo.datos.puntos)} puntos · {numero.format(resultado.horas)} h estimadas</span>
            <time dateTime={new Date(trabajo.fecha).toISOString()}>{fechaCorta.format(trabajo.fecha)}</time>
          </span>
          <strong className="precio-ficha">{precioEstimado.format(resultado.precioJusto)}</strong>
          <ChevronDown size={20} aria-hidden="true" />
        </summary>
        <div className="seguimiento-trabajo">
          <div className="datos-seguimiento">
            <h2>Tiempo del trabajo</h2>
            <dl>
              <div><dt>Estimado</dt><dd>{numero.format(resultado.horas)} h</dd></div>
              <div><dt>Real</dt><dd>{horasReales === undefined ? 'Pendiente' : numero.format(horasReales) + ' h'}</dd></div>
              <div><dt>Diferencia</dt><dd>{textoDiferencia}</dd></div>
            </dl>
            <p className="nota-prueba">Prueba: {trabajo.pruebaNombre} · Lana: {trabajo.lanaNombre}</p>
          </div>
          <form onSubmit={(evento) => void guardarDatos(evento)} noValidate className="formulario-trabajo"
            onChange={() => { ponerAviso(''); ponerError(''); }}>
            <Campo nombre="nombreTrabajo" etiqueta="Nombre del trabajo" ejemplo="Bolso de algodón"
              texto={nombre} alCambiar={cambiarNombre} alfanumerico />
            <Campo nombre="horasReales" etiqueta="Horas reales (opcional)" unidad="h" ejemplo="4,5"
              texto={horas} alCambiar={cambiarHoras} opcional />
            <p className="nota-prueba">Por ejemplo, escribe 4,5 para 4 horas y 30 minutos.</p>
            <button className="boton-secundario" type="submit" disabled={guardando}><Save size={17} aria-hidden="true" /> Guardar cambios</button>
            {aviso && <p className="confirmacion" role="status">{aviso}</p>}
            {error && <p className="error" role="alert">{error}</p>}
          </form>
          <div className="foto-trabajo">
            <h2>Foto opcional</h2>
            {url && <img className="foto-vista" src={url} alt={'Foto de ' + nombreTrabajo} loading="lazy" />}
            <div className="acciones-prueba">
              <label className="boton-secundario elegir-foto">
                <ImagePlus size={17} aria-hidden="true" /> {url ? 'Cambiar foto' : 'Agregar foto'}
                <input type="file" accept="image/*" disabled={fotoOcupada} onChange={(evento) => void cambiarFoto(evento)} />
              </label>
              {url && <button type="button" className="boton-secundario boton-borrar" disabled={fotoOcupada}
                onClick={() => void quitarFoto()}><Trash2 size={17} aria-hidden="true" /> Quitar foto</button>}
            </div>
            {avisoFoto && <p className="confirmacion" role="status">{avisoFoto}</p>}
            {errorFoto && <p className="error" role="alert">{errorFoto}</p>}
          </div>
        </div>
        <DetalleCalculo calculo={trabajo} />
      </details>
    </li>
  );
}

export function PantallaHistorial({ historial, actualizar, fotos }: Props) {
  return (
    <>
      <section className="intro">
        <h1>Historial</h1>
        <p>Consulta tus trabajos guardados y registra cuánto tiempo te tomó tejerlos.</p>
      </section>
      {historial.length === 0 ? (
        <section className="panel estado-vacio">
          <h2>Todavía no tienes trabajos guardados</h2>
          <p>Guarda un cálculo para ver tu trabajo aquí.</p>
          <a className="boton" href="#calculadora">Ir a Calculadora</a>
        </section>
      ) : (
        <ul className="lista-historial">
          {historial.map((trabajo, indice) => <FichaTrabajo key={trabajo.id}
            trabajo={trabajo} abierta={indice === 0} actualizar={actualizar} fotos={fotos} />)}
        </ul>
      )}
    </>
  );
}