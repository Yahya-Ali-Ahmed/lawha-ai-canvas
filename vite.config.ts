import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import handler from './api/intent.ts';

function localIntentApiPlugin(env: Record<string, string>): Plugin {
  const attachMiddleware = (middlewares: Connect.Server) => {
    middlewares.use('/api/intent', (req, res, next) => {
      if (!process.env.GEMINI_API_KEY && env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
      }
      if (!process.env.GEMINI_MODEL && env.GEMINI_MODEL) {
        process.env.GEMINI_MODEL = env.GEMINI_MODEL;
      }
      void Promise.resolve(handler(req, res)).catch(() => next());
    });
  };

  return {
    name: 'lawha-local-api',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const base = process.env.VITE_BASE_PATH || '/';
  return {
    base,
    plugins: [react(), localIntentApiPlugin(env)],
    test: {
      environment: 'node',
      include: ['tests/**/*.test.ts'],
    },
  };
});
