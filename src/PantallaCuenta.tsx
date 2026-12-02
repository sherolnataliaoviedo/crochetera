import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

interface Props {
  sesion: Session | null;
  pendienteMigrar: boolean;
  datosDisponibles: boolean;
  migrar: () => Promise<void>;
  recargar: () => Promise<void>;
}

export function PantallaCuenta({ sesion, pendienteMigrar, datosDisponibles, migrar, recargar }: Props) {
  const [registrar, cambiarRegistro] = useState(false);
  const [confirmarImportacion, pedirConfirmacion] = useState(false);
  const [ocupada, indicarOcupada] = useState(false);
  const [aviso, ponerAviso] = useState('');
  const [error, ponerError] = useState('');

  function cambiarModo() {
    cambiarRegistro(!registrar);
    ponerError('');
    ponerAviso('');
  }

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!supabase || ocupada) return;
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const email = String(datos.get('correo') ?? '').trim();
    const password = String(datos.get('contrasena') ?? '');
    indicarOcupada(true);
    ponerError('');
    ponerAviso('');
    try {
      if (registrar) {
        const { data, error: problema } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: location.origin + location.pathname },
        });
        if (problema) {
          ponerError(problema.code === 'email_address_not_authorized'
            ? 'El proyecto todavía no está configurado para enviar confirmaciones a este correo.'
            : 'No pudimos crear la cuenta. Revisa el correo y la contraseña, o inténtalo más tarde.');
        } else if (!data.session) {
          ponerAviso('Revisa tu correo para confirmar la cuenta. Luego podrás iniciar sesión.');
          formulario.reset();
        }
      } else {
        const { error: problema } = await supabase.auth.signInWithPassword({ email, password });
        if (problema) {
          ponerError(problema.code === 'email_not_confirmed'
            ? 'Confirma tu cuenta desde el correo de registro y vuelve a intentar.'
            : 'No pudimos iniciar sesión. Revisa el correo, la contraseña y tu conexión.');
        }
      }
    } catch {
      ponerError('No pudimos conectarnos con Supabase. Revisa tu conexión.');
    } finally {
      indicarOcupada(false);
    }
  }

  async function salir() {
    if (!supabase || ocupada) return;
    indicarOcupada(true);
    ponerError('');
    try {
      const { error: problema } = await supabase.auth.signOut({ scope: 'local' });
      if (problema) throw problema;
    } catch {
      ponerError('No pudimos cerrar la sesión. Inténtalo de nuevo.');
    } finally {
      indicarOcupada(false);
    }
  }

  async function copiar() {
    if (ocupada) return;
    indicarOcupada(true);
    ponerError('');
    try {
      await migrar();
      pedirConfirmacion(false);
      ponerAviso('Tus datos de este navegador ya están en tu cuenta.');
    } catch {
      ponerError('La copia quedó pendiente. Tus datos locales siguen aquí. Inténtalo de nuevo con internet.');
    } finally {
      indicarOcupada(false);
    }
  }

  return (
    <>
      <section className="intro">
        <h1>Cuenta</h1>
        <p>Usa tus pruebas, lanas y trabajos guardados en tus dispositivos.</p>
      </section>
      {!supabase ? (
        <section className="panel estado-vacio">
          <h2>La nube todavía no está configurada</h2>
          <p>Puedes seguir usando Crochetera y guardar datos en este navegador.</p>
          <a className="boton" href="#prueba">Ir a Prueba</a>
        </section>
      ) : sesion ? (
        <section className="panel panel-cuenta">
          <h2>Tu cuenta</h2>
          <p className="correo-cuenta">{sesion.user.email}</p>
          <div className="acciones-prueba">
            <button className="boton-secundario" type="button" disabled={ocupada} onClick={() => void recargar()}>Actualizar datos</button>
            <button className="boton-secundario" type="button" disabled={ocupada} onClick={() => void salir()}>Cerrar sesión</button>
          </div>
          {datosDisponibles && pendienteMigrar && <div className="importar-cuenta">
            <h3>Datos guardados en este navegador</h3>
            {confirmarImportacion ? (
              <>
                <p>Se copiarán las pruebas, lanas, trabajos y fotos locales al perfil de este correo. Los originales quedarán como respaldo en este navegador.</p>
                <div className="acciones-prueba">
                  <button className="boton-secundario" type="button" disabled={ocupada} onClick={() => void copiar()}>
                    {ocupada ? 'Copiando…' : 'Confirmar copia'}
                  </button>
                  <button className="boton-secundario" type="button" disabled={ocupada} onClick={() => pedirConfirmacion(false)}>Cancelar</button>
                </div>
              </>
            ) : (
              <button className="boton-secundario" type="button" onClick={() => pedirConfirmacion(true)}>Importar mis datos locales</button>
            )}
          </div>}
          {aviso && <p className="confirmacion" role="status">{aviso}</p>}
          {error && <p className="error" role="alert">{error}</p>}
        </section>
      ) : (
        <section className="panel panel-cuenta">
          <h2>{registrar ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
          <form className="formulario-cuenta" onSubmit={(evento) => void entrar(evento)} key={String(registrar)}>
            <label className="campo">
              <span>Correo electrónico</span>
              <span className="entrada"><input type="email" name="correo" autoComplete="email" required /></span>
            </label>
            <label className="campo">
              <span>Contraseña</span>
              <span className="entrada"><input type="password" name="contrasena"
                autoComplete={registrar ? 'new-password' : 'current-password'} minLength={registrar ? 8 : undefined} required /></span>
              {registrar && <small className="nota-prueba">Usa al menos 8 caracteres.</small>}
            </label>
            {aviso && <p className="confirmacion" role="status">{aviso}</p>}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="boton" type="submit" disabled={ocupada}>
              {ocupada ? 'Un momento…' : registrar ? 'Crear cuenta' : 'Iniciar sesión'}
            </button>
          </form>
          <button className="boton-secundario" type="button" disabled={ocupada} onClick={cambiarModo}>
            {registrar ? 'Ya tengo una cuenta' : 'Quiero crear una cuenta'}
          </button>
        </section>
      )}
    </>
  );
}