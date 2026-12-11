import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { applySecurityHeaders } from './server/security.js';
import { createSscasnApiMiddleware } from './server/sscasnGateway.js';

function sscasnBackendPlugin() {
  const attach = (server, isDev) => {
    const apiMiddleware = createSscasnApiMiddleware({ isDev });
    server.middlewares.use((req, res, next) => {
      applySecurityHeaders(res, { isDev });
      return apiMiddleware(req, res, next);
    });
  };

  return {
    name: 'sscasn-backend-gateway',
    configureServer(server) {
      attach(server, true);
    },
    configurePreviewServer(server) {
      attach(server, false);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), sscasnBackendPlugin()],
  server: {
    port: 5173,
    open: false,
  },
});
