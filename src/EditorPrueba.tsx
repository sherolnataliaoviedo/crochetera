import { useState } from 'react';
import type { FormEvent } from 'react';
import { Check } from 'lucide-react';
import { calcularPrueba, contarPuntos, esEnteroPositivo, esPrueba, tiempoEnSegundos, totalDePuntos } from './calculos';
import type { Prueba } from './calculos';
import { Campo, convertirNumero, numero, Resultados } from './formulario';
import type { DatosPrueba, PruebaGuardada } from './pruebas';
import { Cronometro } from './Cronometro';

function textoNumero(valor?: number | null) {
  return valor == null ? '' : String(valor).replace('.', ',');
}

function datosIniciales(prueba: PruebaGuardada | undefined, rehacer: boolean) {
  const medida = rehacer ? undefined : prueba;
  const tiempo = medida ? Math.round(medida.duracionSegundos) : undefined;
  const recuento = prueba && 'vueltas' in prueba ? prueba : undefined;
  return {
    nombre: prueba?.nombre ?? '',
    tipoPunto: prueba?.tipoPunto ?? '',
    tipoLana: prueba?.tipoLana ?? '',
    crochetMm: textoNumero(prueba?.crochetMm),
    puntosPorVuelta: textoNumero(recuento?.puntosPorVuelta),
    vueltas: textoNumero(recuento?.vueltas),
    ancho: textoNumero(medida?.ancho),
    alto: textoNumero(medida?.alto),
    gramos: textoNumero(medida?.gramos),
    minutos: textoNumero(tiempo === undefined ? undefined : Math.floor(tiempo / 60)),
    segundos: textoNumero(tiempo === undefined ? undefined : tiempo % 60),
  };
}

interface Props {
  prueba?: PruebaGuardada;
  rehacer: boolean;
  guardar: (datos: Prueba & DatosPrueba) => Promise<void>;
  ocupada: boolean;
  limpiarAviso: () => void;
}

export function EditorPrueba({ prueba, rehacer, guardar, ocupada, limpiarAviso }: Props) {
  const [campos, cambiarCampos] = useState(() => datosIniciales(prueba, rehacer));
  const [error, avisarError] = useState('');
  const puntosPorVuelta = convertirNumero(campos.puntosPorVuelta);
  const vueltas = convertirNumero(campos.vueltas);
  const ancho = convertirNumero(campos.ancho);
  const alto = convertirNumero(campos.alto);
  const gramos = convertirNumero(campos.gramos);
  const minutos = campos.minutos.trim() ? convertirNumero(campos.minutos) : 0;
  const segundos = campos.segundos.trim() ? convertirNumero(campos.segundos) : 0;
  const tiempoValido = Number.isSafeInteger(minutos) && minutos >= 0 && Number.isInteger(segundos)
    && segundos >= 0 && segundos < 60 && esEnteroPositivo(tiempoEnSegundos(minutos, segundos));
  const duracionIngresada = tiempoValido ? tiempoEnSegundos(minutos, segundos) : NaN;
  const duracionSegundos = prueba && !rehacer && duracionIngresada === Math.round(prueba.duracionSegundos)
    ? prueba.duracionSegundos : duracionIngresada;
  const recuentoAnterior = prueba && !rehacer && 'puntosTotales' in prueba ? prueba.puntosTotales : undefined;
  const recuento = esEnteroPositivo(puntosPorVuelta) && esEnteroPositivo(vueltas)
    && esEnteroPositivo(contarPuntos(puntosPorVuelta, vueltas))
    ? { puntosPorVuelta, vueltas }
    : recuentoAnterior && !campos.puntosPorVuelta.trim() && !campos.vueltas.trim()
      ? { puntosTotales: recuentoAnterior }
      : undefined;
  const pesoValido = /^\d+(?:[.,]\d)?$/.test(campos.gramos.trim())
    || (!rehacer && gramos === prueba?.gramos);
  const medidas = recuento && { ...recuento, ancho, alto, gramos, duracionSegundos };
  const resultados = pesoValido && esPrueba(medidas) ? calcularPrueba(medidas) : undefined;

  function campo(nombre: keyof typeof campos) {
    return {
      nombre,
      texto: campos[nombre],
      alCambiar(texto: string) {
        cambiarCampos((actuales) => ({ ...actuales, [nombre]: texto }));
        avisarError('');
        limpiarAviso();
      },
    };
  }

  function usarTiempo(tiempo: number) {
    cambiarCampos((actuales) => ({
      ...actuales,
      minutos: String(Math.floor(tiempo / 60)),
      segundos: String(tiempo % 60),
    }));
    avisarError('');
    limpiarAviso();
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ocupada) return;
    const ficha = {
      nombre: campos.nombre.trim(),
      tipoPunto: campos.tipoPunto.trim(),
      tipoLana: campos.tipoLana.trim(),
      crochetMm: convertirNumero(campos.crochetMm),
    };
    if (!ficha.nombre) return avisarError('Escribe un nombre para tu prueba.');
    if (!recuentoAnterior && (!ficha.tipoPunto || !ficha.tipoLana || !ficha.crochetMm)) {
      return avisarError('Completa el tipo de punto, el tipo de lana y el tamaño del crochet en milímetros.');
    }
    if (campos.crochetMm.trim() && (!Number.isFinite(ficha.crochetMm) || ficha.crochetMm <= 0)) {
      return avisarError('Escribe un tamaño de crochet mayor que cero.');
    }
    if (!recuento) return avisarError('Escribe cantidades enteras mayores que cero para los puntos y las vueltas.');
    if (!tiempoValido) return avisarError('Escribe un tiempo mayor que cero. Usa de 0 a 59 segundos y pon el resto en minutos.');
    if (!pesoValido || gramos <= 0) return avisarError('Escribe un peso mayor que cero, con hasta un decimal. Por ejemplo, 2,5 g.');
    if (!esPrueba(medidas)) return avisarError('Escribe un ancho y un alto mayores que cero.');
    try {
      await guardar({ ...medidas, ...ficha, crochetMm: ficha.crochetMm || null });
      avisarError('');
    } catch {
      avisarError('No pudimos guardar tu prueba. Inténtalo de nuevo.');
    }
  }

  return (
    <>
      <form id="formulario-prueba" noValidate onSubmit={(evento) => void enviar(evento)}>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <div className="col-span-2">
            <Campo {...campo('nombre')} etiqueta="Nombre de la prueba" ejemplo="Punto bajo con algodón" alfanumerico />
          </div>
          <Campo {...campo('tipoPunto')} etiqueta="Tipo de punto" ejemplo="Punto bajo" alfanumerico opcional={!!recuentoAnterior} />
          <Campo {...campo('tipoLana')} etiqueta="Tipo de lana" ejemplo="Algodón" alfanumerico opcional={!!recuentoAnterior} />
          <div className="col-span-2">
            <Campo {...campo('crochetMm')} etiqueta="Tamaño de crochet" unidad="mm" ejemplo="3,5" opcional={!!recuentoAnterior} />
          </div>
          <Campo {...campo('puntosPorVuelta')} etiqueta="Puntos del cuadro" ejemplo="10" entero opcional={!!recuentoAnterior} />
          <Campo {...campo('vueltas')} etiqueta="Vueltas" ejemplo="10" entero opcional={!!recuentoAnterior} />
          {recuentoAnterior !== undefined && <p className="nota-prueba col-span-2">
            Tu prueba anterior tiene {numero.format(recuentoAnterior)} puntos en total. Si sabes cuántos puntos y vueltas tejiste, puedes agregarlos.
          </p>}
          <Campo {...campo('ancho')} etiqueta="Ancho" unidad="cm" ejemplo="10" />
          <Campo {...campo('alto')} etiqueta="Alto" unidad="cm" ejemplo="10" />
          <fieldset className="col-span-2 grid grid-cols-2 gap-x-3">
            <legend>Tiempo de tejido</legend>
            <Campo {...campo('minutos')} etiqueta="Minutos" ejemplo="0" entero opcional />
            <Campo {...campo('segundos')} etiqueta="Segundos" ejemplo="0" entero opcional />
          </fieldset>
          <div className="col-span-2"><Cronometro usarTiempo={usarTiempo} /></div>
          <div className="col-span-2">
            <Campo {...campo('gramos')} etiqueta="Peso del cuadro" unidad="g" ejemplo="2,5" />
          </div>
          {gramos > 0 && gramos < 3 && <p className="aviso-peso col-span-2" role="status">
            Tu cuadro pesa muy poco y la pesa puede no ser exacta. Para más precisión, haz una prueba más grande
          </p>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="boton" type="submit" disabled={ocupada}>
          <Check size={20} aria-hidden="true" /> {rehacer ? 'Guardar nueva medición' : prueba ? 'Guardar cambios' : 'Guardar prueba'}
        </button>
      </form>
      {recuento && <Resultados titulo="Rendimiento de tu prueba" datos={[
        ['Puntos totales', numero.format(totalDePuntos(recuento))],
        ...(resultados ? [
          ['Puntos por cm²', numero.format(resultados.puntosPorCm2)],
          ['Segundos por punto', numero.format(resultados.segundosPorPunto) + ' s'],
          ['Gramos por punto', numero.format(resultados.gramosPorPunto) + ' g'],
        ] as [string, string][] : []),
      ]} />}
    </>
  );
}