import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Calculator, createLucideIcon, History, Ruler, UserRound } from 'lucide-react';
import { actualizarTrabajo, guardarCalculo } from './historial';
import type { Estimacion, Trabajo } from './historial';
import { PantallaCalculadora } from './PantallaCalculadora';
import { PantallaCuenta } from './PantallaCuenta';
import { PantallaHistorial } from './PantallaHistorial';
import { PantallaLana } from './PantallaLana';
import { PantallaPrueba } from './PantallaPrueba';
import { supabase } from './supabase';
import { useDatosCrochetera } from './useDatosCrochetera';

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

type Seccion = keyof typeof secciones | 'cuenta';

function seccionActual(): Seccion {
  const hash = location.hash.slice(1);
  return hash === 'cuenta' || Object.hasOwn(secciones, hash) ? hash as Seccion : 'prueba';
}

function AreaDeTrabajo({ sesion, seccion }: { sesion: Session | null; seccion: Seccion }) {
  const datos = useDatosCrochetera(sesion?.user.id);
  const { biblioteca, lanas, historial } = datos.panel;
  const enLaNube = !!sesion;

  async function registrarCalculo(calculo: Estimacion, nombreTrabajo: string) {
    await datos.ejecutar((almacen) => guardarCalculo(calculo, nombreTrabajo, almacen));
    if (location.hash === '#calculadora') location.hash = 'historial';
  }

  async function guardarSeguimiento(id: string, cambios: Trabajo) {
    await datos.ejecutar((almacen) => actualizarTrabajo(id, cambios, almacen));
  }

  return (
    <>
      {datos.errorNube && <div className="panel aviso-nube" role="status">
        <p>No pudimos actualizar tu cuenta. Revisa tu conexión y vuelve a intentar.</p>
        <button className="boton-secundario" type="button" onClick={() => void datos.recargar()}>Volver a intentar</button>
      </div>}
      {seccion === 'cuenta' && <PantallaCuenta sesion={sesion} pendienteMigrar={datos.pendienteMigrar}
        datosDisponibles={datos.perfilDisponible} migrar={datos.migrar} recargar={datos.recargar} />}
      {seccion !== 'cuenta' && datos.cargando && <p className="panel" role="status">Cargando tus datos de la nube…</p>}
      {(!enLaNube || datos.perfilDisponible) && <>
        {seccion !== 'cuenta' && datos.pendienteMigrar && <div className="panel aviso-nube">
          <p>Hay datos guardados en este navegador.</p>
          <a className="boton-secundario" href="#cuenta">Importar datos</a>
        </div>}
        <div hidden={seccion !== 'prueba'}>
          <PantallaPrueba biblioteca={biblioteca} ejecutar={datos.ejecutar} enLaNube={enLaNube} />
        </div>
        {seccion === 'calculadora' && <PantallaCalculadora {...biblioteca} lanas={lanas} guardar={registrarCalculo} />}
        {seccion === 'lana' && <PantallaLana lanas={lanas} ejecutar={datos.ejecutar} enLaNube={enLaNube} />}
        {seccion === 'historial' && <PantallaHistorial historial={historial} actualizar={guardarSeguimiento} fotos={datos.accesosFotos} />}
      </>}
    </>
  );
}

export function App() {
  const [seccion, cambiarSeccion] = useState(seccionActual);
  const [sesion, cambiarSesion] = useState<Session | null | undefined>(supabase ? undefined : null);

  useEffect(() => {
    function navegar() {
      cambiarSeccion(seccionActual());
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', navegar);
    return () => window.removeEventListener('hashchange', navegar);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evento, actual) => cambiarSesion(actual));
    return () => subscription.unsubscribe();
  }, []);

  return (
    <div className="app">
      <header className="encabezado">
        <div className="marca-icono"><Spool size={25} strokeWidth={1.9} aria-hidden="true" /></div>
        <div>
          <p className="marca">Crochetera</p>
          <p className="lema">Tu calculadora y cuaderno de cuentas de tejidos</p>
        </div>
        <a className="boton-secundario enlace-cuenta" href="#cuenta" aria-current={seccion === 'cuenta' ? 'page' : undefined}>
          <UserRound size={18} aria-hidden="true" /> Cuenta
        </a>
      </header>
      <main>
        {sesion === undefined ? <p className="panel" role="status">Abriendo Crochetera…</p>
          : <AreaDeTrabajo key={sesion?.user.id ?? 'local'} sesion={sesion} seccion={seccion} />}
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