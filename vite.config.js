import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// The API sets its refresh-token cookie with SameSite=Strict, so the browser must see the API on the same origin as the
// app. The proxy below does that for `npm run dev` AND `npm run preview`. The page must be opened on one of the
// backend's CORS_ORIGIN values (default http://localhost:5173) — hence strictPort, so a busy port fails loudly
// instead of silently moving to 5174 (where /auth/refresh would be rejected by the API's origin check).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxy = { '/api': { target: env.VITE_API_TARGET || 'http://localhost:4000', changeOrigin: false } };
  return { plugins: [react()], server: { port: 5173, strictPort: true, proxy }, preview: { port: 5173, strictPort: true, proxy } };
});
