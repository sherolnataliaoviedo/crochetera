import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

const publicFiles = ['app.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];

export default defineConfig(({ mode }) => {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: clave } =
    loadEnv(mode, process.cwd(), 'VITE_SUPABASE_');
  if (url || clave) {
    if (!url || !clave?.startsWith('sb_publishable_')) {
      throw new Error('Configura la URL de Supabase y una clave que empiece por sb_publishable_.');
    }
    const proyecto = new URL(url);
    const local = ['localhost', '127.0.0.1'].includes(proyecto.hostname);
    if (proyecto.protocol !== 'https:' && !(local && proyecto.protocol === 'http:')) {
      throw new Error('La URL de Supabase debe usar HTTPS, excepto para pruebas locales.');
    }
  }

  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'crochetera-offline',
        apply: 'build',
        enforce: 'post',
        generateBundle(_, bundle) {
          const worker = readFileSync(new URL('./src/service-worker.js', import.meta.url), 'utf8');
          const version = createHash('sha256').update(worker);
          for (const name of publicFiles) {
            version.update(readFileSync(new URL('./public/' + name, import.meta.url)));
          }
          // Los archivos que agregue el proveedor para desplegar no forman parte de la app.
          const nombresApp = Object.keys(bundle).filter((name) => name === 'index.html' || name.startsWith('assets/')).sort();
          const files = [...nombresApp.filter((name) => name !== 'index.html'), ...publicFiles].sort();
          for (const name of nombresApp) {
            const item = bundle[name];
            version.update(name).update(item.type === 'asset' ? item.source : item.code);
          }
          this.emitFile({
            type: 'asset',
            fileName: 'service-worker.js',
            source: 'const version = ' + JSON.stringify(version.digest('hex').slice(0, 16)) + ';\n'
              + 'const files = ' + JSON.stringify(files) + ';\n' + worker,
          });
        },
      },
    ],
  };
});
