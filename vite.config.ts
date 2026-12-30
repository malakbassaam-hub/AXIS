// Vite's local development server injects CSS. Production builds retain the strict self-hosted policy in index.html.
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [{
    name: 'axis-local-development-styles',
    transformIndexHtml(html, context) {
      return context.server ? html.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'") : html;
    },
  }],
  build: { target: 'es2023', sourcemap: true },
});
