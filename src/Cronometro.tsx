import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';

export function Cronometro({ usarTiempo }: { usarTiempo: (segundos: number) => void }) {
  const [inicio, ponerInicio] = useState<number | null>(null);
  const [acumulado, guardarAcumulado] = useState(0);
  const [ahora, ponerAhora] = useState(0);

  useEffect(() => {
    if (inicio === null) return;
    const intervalo = window.setInterval(() => ponerAhora(performance.now()), 200);
    return () => window.clearInterval(intervalo);
  }, [inicio]);

  const segundos = Math.floor((acumulado + (inicio === null ? 0 : ahora - inicio)) / 1000);
  const reloj = [Math.floor(segundos / 60), segundos % 60]
    .map((parte) => String(parte).padStart(2, '0')).join(':');

  function iniciar() {
    const instante = performance.now();
    ponerInicio(instante);
    ponerAhora(instante);
  }

  function pausar() {
    const total = acumulado + (inicio === null ? 0 : performance.now() - inicio);
    guardarAcumulado(total);
    ponerInicio(null);
    return Math.floor(total / 1000);
  }

  return (
    <details className="cronometro">
      <summary><Timer size={19} aria-hidden="true" /> Cronómetro opcional</summary>
      <div className="cronometro-contenido">
        <span className="cronometro-reloj" aria-label={Math.floor(segundos / 60) + ' minutos y ' + segundos % 60 + ' segundos'}>{reloj}</span>
        <div className="acciones-prueba">
          {inicio === null ? (
            <button type="button" className="boton-secundario" onClick={iniciar}>
              {acumulado ? 'Continuar' : 'Iniciar'}
            </button>
          ) : <button type="button" className="boton-secundario" onClick={pausar}>Pausar</button>}
          <button type="button" className="boton-secundario" disabled={inicio === null && !acumulado}
            onClick={() => { ponerInicio(null); guardarAcumulado(0); }}>Reiniciar</button>
          <button type="button" className="boton-secundario" disabled={!segundos}
            onClick={() => usarTiempo(pausar())}>Usar tiempo</button>
        </div>
      </div>
    </details>
  );
}