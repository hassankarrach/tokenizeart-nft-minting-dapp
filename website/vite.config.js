import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const root = fileURLToPath(new URL('./', import.meta.url));
export default defineConfig({
  root,
  publicDir: fileURLToPath(new URL('./public', import.meta.url)),
  build: {
    outDir: fileURLToPath(new URL('./dist', import.meta.url)),
    emptyOutDir: true,
    rollupOptions: {input: {
      home: resolve(root, 'index.html'),
      collection: resolve(root, 'collection.html'),
      bonus: resolve(root, 'bonus.html'),
    }},
  },
});
