import { Clock3, Ruler } from 'lucide-react';
import { numero } from './formulario';
import type { Estimacion } from './historial';

export const precioEstimado = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export function DetalleCalculo({ calculo }: { calculo: Estimacion }) {
  const { datos, resultado } = calculo;
  return (
    <div className="detalle-calculo">
      <div className="metricas-calculo">
        <section className="panel metrica-calculo">
          <Ruler size={21} aria-hidden="true" />
          <h3>Área aproximada</h3>
          <strong>{numero.format(resultado.area)} <small>cm²</small></strong>
        </section>
        <section className="panel metrica-calculo">
          <Clock3 size={21} aria-hidden="true" />
          <h3>Horas de trabajo</h3>
          <strong>{numero.format(resultado.horas)} <small>h</small></strong>
        </section>
      </div>
      <section className="panel tarjeta-calculo">
        <h3>Lana necesaria</h3>
        <dl>
          <div><dt>Para el tejido</dt><dd>{numero.format(resultado.gramosBase)} g</dd></div>
          <div><dt>Margen de seguridad ({numero.format(datos.margenLana)} %)</dt><dd>+ {numero.format(resultado.gramosExtra)} g</dd></div>
          <div className="fila-total"><dt>Total con margen</dt><dd>{numero.format(resultado.gramos)} g</dd></div>
          <div><dt>Ovillos completos de {numero.format(datos.gramosOvillo)} g</dt><dd>{numero.format(resultado.ovillos)}</dd></div>
        </dl>
      </section>
      <section className="panel tarjeta-calculo">
        <h3>Desglose del precio</h3>
        <dl>
          <div>
            <dt>Material <small>Por los gramos con margen</small></dt>
            <dd>{precioEstimado.format(resultado.costoMaterial)}</dd>
          </div>
          <div>
            <dt>Mano de obra <small>{numero.format(resultado.horas)} h × {precioEstimado.format(datos.tarifaHora)} por hora</small></dt>
            <dd>{precioEstimado.format(resultado.manoDeObra)}</dd>
          </div>
          <div><dt>Subtotal</dt><dd>{precioEstimado.format(resultado.subtotal)}</dd></div>
          <div><dt>Ganancia ({numero.format(datos.porcentajeGanancia)} %)</dt><dd>+ {precioEstimado.format(resultado.ganancia)}</dd></div>
          <div className="precio-justo"><dt>Precio justo <small>Pesos colombianos</small></dt><dd>{precioEstimado.format(resultado.precioJusto)}</dd></div>
        </dl>
      </section>
    </div>
  );
}