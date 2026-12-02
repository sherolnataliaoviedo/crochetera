import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const publicFiles = ['app.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];

export default defineConfig({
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
});
