export const numero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 6 });

export const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 0,
});

export const pesosPorGramo = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 4,
});

export function leerNumero(campos: FormData, nombre: string) {
  return convertirNumero(String(campos.get(nombre) ?? ''));
}

export function convertirNumero(texto: string) {
  const valor = texto.trim();
  return /^\d+(?:[.,]\d+)?$/.test(valor) ? Number(valor.replace(',', '.')) : NaN;
}

export function Campo({ nombre, etiqueta, unidad, ejemplo, valor, entero, texto, alCambiar, alfanumerico, opcional }: {
  nombre: string;
  etiqueta: string;
  unidad?: string;
  ejemplo: string;
  valor?: number;
  entero?: boolean;
  texto?: string;
  alCambiar?: (texto: string) => void;
  alfanumerico?: boolean;
  opcional?: boolean;
}) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      <span className="entrada">
        <input
          name={nombre}
          inputMode={alfanumerico ? 'text' : entero ? 'numeric' : 'decimal'}
          placeholder={ejemplo}
          defaultValue={valor === undefined ? undefined : String(valor).replace('.', ',')}
          value={texto}
          onChange={alCambiar && ((evento) => alCambiar(evento.target.value))}
          maxLength={alfanumerico ? 100 : undefined}
          autoComplete="off"
          required={!opcional}
        />
        {unidad && <span>{unidad}</span>}
      </span>
    </label>
  );
}

export function Resultados({ titulo, datos }: { titulo: string; datos: [string, string][] }) {
  return (
    <section className="resultados" aria-live="polite">
      <h2>{titulo}</h2>
      <dl>
        {datos.map(([etiqueta, valor]) => (
          <div key={etiqueta}><dt>{etiqueta}</dt><dd>{valor}</dd></div>
        ))}
      </dl>
    </section>
  );
}
