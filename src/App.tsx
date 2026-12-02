import { useEffect, useState } from 'react';
import { Calculator, createLucideIcon, History, Ruler } from 'lucide-react';
import { PantallaCalculadora } from './PantallaCalculadora';
import { PantallaHistorial } from './PantallaHistorial';
import { actualizarTrabajo, guardarCalculo, leerHistorial } from './historial';
import type { Estimacion, Trabajo } from './historial';
import { leerPruebas } from './pruebas';
import { PantallaLana } from './PantallaLana';
import { leerLanas } from './lanas';
import { PantallaPrueba } from './PantallaPrueba';

const Spool = createLucideIcon('Ovillo', [
  ['circle', { cx: '11', cy: '11', r: '8', key: 'contorno' }],
  ['path', { d: 'M3 10c5 0 9-3 11-6M4 15c6 0 11-4 13-9M7 18c5-1 9-4 12-8M15 18c1 3 4 3 6 1', key: 'hilo' }],
]);

const secciones = {
  prueba: { nombre: 'Prueba', icono: Ruler },
  lana: { nombre: 'Lana', icono: Spool },
  calculadora: { nombre: 'Calculadora', icono: Calculator },
  historial: { nombre: 'Historial', icono: History },
};

type Seccion = keyof typeof secciones;

function seccionActual(): Seccion {
  const hash = location.hash.slice(1);
  return Object.hasOwn(secciones, hash) ? hash as Seccion : 'prueba';
}

export function App() {
  const [seccion, cambiarSeccion] = useState(seccionActual);
  const [biblioteca, cambiarBiblioteca] = useState(leerPruebas);
  const [lanas, cambiarLanas] = useState(leerLanas);
  const [historial, cambiarHistorial] = useState(leerHistorial);

  useEffect(() => {
    function navegar() {
      cambiarSeccion(seccionActual());
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', navegar);
    return () => window.removeEventListener('hashchange', navegar);
  }, []);

  function registrarCalculo(calculo: Estimacion, nombreTrabajo: string) {
    cambiarHistorial(guardarCalculo(calculo, nombreTrabajo));
    location.hash = 'historial';
  }

  function guardarSeguimiento(id: string, cambios: Trabajo) {
    cambiarHistorial(actualizarTrabajo(id, cambios));
  }

  return (
    <div className="app">
      <header className="encabezado">
        <div className="marca-icono"><Spool size={25} strokeWidth={1.9} aria-hidden="true" /></div>
        <div>
          <p className="marca">Crochetera</p>
          <p className="lema">Tu calculadora y cuaderno de cuentas de tejidos</p>
        </div>
      </header>
      <main>
        <div hidden={seccion !== 'prueba'}>
          <PantallaPrueba biblioteca={biblioteca} cambiarBiblioteca={cambiarBiblioteca} />
        </div>
        {seccion === 'calculadora' && <PantallaCalculadora {...biblioteca} lanas={lanas} guardar={registrarCalculo} />}
        {seccion === 'lana' && <PantallaLana lanas={lanas} cambiarLanas={cambiarLanas} />}
        {seccion === 'historial' && <PantallaHistorial historial={historial} actualizar={guardarSeguimiento} />}
      </main>
      <nav className="barra" aria-label="Secciones de Crochetera">
        <div className="grid grid-cols-4">
          {Object.entries(secciones).map(([id, { nombre, icono: Icono }]) => (
            <a key={id} href={'#' + id} aria-current={seccion === id ? 'page' : undefined}>
              <span><Icono size={22} strokeWidth={1.9} aria-hidden="true" /></span>
              {nombre}
            </a>
          ))}
        </div>
      </nav>
    </div>
  );
}
