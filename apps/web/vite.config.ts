import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const rootDir = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig(({ mode }) => {
  // One .env at the repo root drives both apps.
  const env = loadEnv(mode, rootDir, '');
  const port = Number(env.WEB_PORT ?? 5173);

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        // Use the shared package source directly so edits show up without a rebuild.
        '@form-builder/schema': fileURLToPath(
          new URL('../../packages/schema/src/index.ts', import.meta.url),
        ),
      },
    },
    server: {
      port,
      strictPort: true,
      proxy: {
        '/api': env.API_URL ?? 'http://localhost:3000',
      },
    },
    preview: { port },
  };
});
