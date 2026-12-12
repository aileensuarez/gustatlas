import { defineConfig } from 'vite';

const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
if (base && (!/^\/[a-zA-Z0-9/_-]+$/.test(base) || base.includes('//'))) throw new Error('BASE_PATH must be an absolute path without a trailing slash, query or fragment');
export default defineConfig({
  base: base + '/',
  define: { __BASE_PATH__: JSON.stringify(base) },
  build: { outDir: 'dist/client' },
});
