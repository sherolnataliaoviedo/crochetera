import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Bookmark, Calculator, ChevronDown, ClipboardList } from 'lucide-react';
import { calcularCostoPorGramo, calcularPatron, esEnteroPositivo, MARGEN_LANA_PREDETERMINADO, totalDePuntos } from './calculos';
import { DetalleCalculo } from './DetalleCalculo';
import { Campo, leerNumero, numero, pesos, pesosPorGramo } from './formulario';
import type { Estimacion } from './historial';
import type { LanaGuardada } from './lanas';
import type { BibliotecaPruebas } from './pruebas';

interface Props extends BibliotecaPruebas {
  lanas: LanaGuardada[];
  guardar: (calculo: Estimacion, nombreTrabajo: string) => Promise<void>;
}

export function PantallaCalculadora({ pruebas, predeterminadaId, lanas, guardar }: Props) {
  const [idPrueba, elegirPrueba] = useState(predeterminadaId ?? pruebas[0]?.id ?? '');
  const [idLana, elegirLana] = useState(lanas.length === 1 ? lanas[0].id : '');
  const [calculo, ponerCalculo] = useState<Estimacion>();
  const [error, ponerError] = useState('');
  const [guardando, indicarGuardando] = useState(false);
  const [errorGuardar, ponerErrorGuardar] = useState('');
  const [nombreTrabajo, cambiarNombreTrabajo] = useState('');
  const tituloResultado = useRef<HTMLHeadingElement>(null);
  const prueba = pruebas.find(({ id }) => id === idPrueba);
  const lana = lanas.find(({ id }) => id === idLana);

  useEffect(() => {
    if (calculo) tituloResultado.current?.focus();
  }, [calculo]);

  function limpiarResultado() {
    ponerCalculo(undefined);
    ponerError('');
    ponerErrorGuardar('');
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    limpiarResultado();
    if (!prueba) return;
    if (!lana) return ponerError('Escoge una lana de la lista.');
    const campos = new FormData(evento.currentTarget);
    const puntos = leerNumero(campos, 'puntos');
    const tarifaHora = leerNumero(campos, 'tarifaHora');
    const margenLana = leerNumero(campos, 'margenLana');
    const porcentajeGanancia = String(campos.get('ganancia') ?? '').trim() ? leerNumero(campos, 'ganancia') : 0;

    if (!esEnteroPositivo(puntos)) return ponerError('Escribe un total de puntos entero mayor que cero.');
    if (!Number.isFinite(tarifaHora) || tarifaHora < 0) return ponerError('Escribe un valor por hora mayor o igual a cero.');
    if (![margenLana, porcentajeGanancia].every((valor) => Number.isFinite(valor) && valor >= 0)) {
      return ponerError('Escribe un margen válido y, si quieres ganancia, un porcentaje válido. Ambos deben ser cero o más.');
    }
    const datos = {
      puntos, tarifaHora, margenLana, porcentajeGanancia,
      gramosOvillo: lana.gramosOvillo, precioOvillo: lana.precioOvillo,
    };
    const resultado = calcularPatron(prueba, datos);
    if (!Object.values(resultado).every(Number.isFinite)) return ponerError('Algunos valores son demasiado grandes para calcular. Revisa los datos.');
    ponerCalculo({
      id: crypto.getRandomValues(new Uint32Array(4)).join('-'),
      pruebaNombre: prueba.nombre,
      lanaNombre: lana.nombre,
      datos,
      resultado,
    });
  }

  async function guardarResultado() {
    if (!calculo || guardando) return;
    indicarGuardando(true);
    try {
      await guardar(calculo, nombreTrabajo);
    } catch {
      ponerErrorGuardar('No pudimos guardar el cálculo. Inténtalo de nuevo.');
    } finally {
      indicarGuardando(false);
    }
  }

  return (
    <>
      <section className="intro">
        <h1>Calculadora</h1>
        <p>Estima cuánta lana y tiempo necesitas, y cuánto cobrar por tu tejido.</p>
      </section>
      <div className="columnas">
        {prueba && lanas.length > 0 ? (
          <form className="panel formulario-calculo" noValidate onSubmit={enviar} onChange={limpiarResultado}>
            <h2>Datos del patrón</h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              <div className="col-span-2">
                <Campo nombre="puntos" etiqueta="Total de puntos del patrón" unidad="puntos" ejemplo="750" entero />
              </div>
              <label className="campo col-span-2">
                <span>Prueba para el cálculo</span>
                <span className="entrada selector">
                  <select value={idPrueba} onChange={(evento) => elegirPrueba(evento.target.value)}>
                    {pruebas.map((guardada) => (
                      <option key={guardada.id} value={guardada.id}>
                        {guardada.nombre} · {numero.format(totalDePuntos(guardada))} puntos · {numero.format(guardada.gramos)} g
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={18} aria-hidden="true" />
                </span>
              </label>
              <label className="campo col-span-2">
                <span>Lana para el cálculo</span>
                <span className="entrada selector">
                  <select value={idLana} required onChange={(evento) => elegirLana(evento.target.value)}>
                    <option value="" disabled>Escoge una lana</option>
                    {lanas.map((guardada) => (
                      <option key={guardada.id} value={guardada.id}>
                        {guardada.nombre} · {numero.format(guardada.gramosOvillo)} g · {pesos.format(guardada.precioOvillo)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={18} aria-hidden="true" />
                </span>
                {lana && <small className="nota-prueba">Costo por gramo: {pesosPorGramo.format(calcularCostoPorGramo(lana.gramosOvillo, lana.precioOvillo))}</small>}
              </label>
              <div className="col-span-2">
                <Campo nombre="tarifaHora" etiqueta="Valor por hora de trabajo" unidad="COP" ejemplo="8000" />
              </div>
              <div className="campo-con-ayuda">
                <Campo nombre="margenLana" etiqueta="Margen de seguridad" unidad="%" ejemplo="10" valor={MARGEN_LANA_PREDETERMINADO} />
                <p className="nota-prueba">Lana extra para empates, remates y errores.</p>
              </div>
              <div className="campo-con-ayuda">
                <Campo nombre="ganancia" etiqueta="Ganancia (opcional)" unidad="%" ejemplo="0" opcional />
                <p className="nota-prueba">Se aplica al material más la mano de obra.</p>
              </div>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="boton" type="submit" disabled={guardando}><Calculator size={20} aria-hidden="true" /> Calcular</button>
          </form>
        ) : (
          <section className="panel estado-vacio">
            <ClipboardList size={32} aria-hidden="true" />
            <h2>{prueba ? 'Primero guarda una lana' : 'Primero guarda tu prueba'}</h2>
            <p>{prueba ? 'Usaremos el peso y el costo del ovillo para calcular el material.' : 'Usaremos los datos de tu muestra para estimar este tejido.'}</p>
            <a className="boton" href={prueba ? '#lana' : '#prueba'}>{prueba ? 'Ir a Lana' : 'Ir a Prueba'}</a>
          </section>
        )}
        {calculo && <section className="resumen-calculo" aria-labelledby="titulo-resultado">
          <h2 id="titulo-resultado" tabIndex={-1} ref={tituloResultado}>Estimación para tu tejido</h2>
          <DetalleCalculo calculo={calculo} />
          <form className="panel guardar-trabajo" onSubmit={(evento) => { evento.preventDefault(); void guardarResultado(); }}>
            <Campo nombre="nombreTrabajo" etiqueta="Nombre del trabajo" ejemplo="Bolso de algodón"
              texto={nombreTrabajo} alCambiar={cambiarNombreTrabajo} alfanumerico opcional />
            {errorGuardar && <p className="error" role="alert">{errorGuardar}</p>}
            <button className="boton" type="submit" disabled={guardando}>
              <Bookmark size={19} aria-hidden="true" /> Guardar este cálculo
            </button>
          </form>
        </section>}
      </div>
    </>
  );
}