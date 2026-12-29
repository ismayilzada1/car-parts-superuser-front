import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// The API sets its refresh-token cookie with SameSite=Strict, so the browser must see the API on the same origin as the
// app. The proxy below does that for `npm run dev` AND `npm run preview`. With strictPort: false, Vite automatically
// picks the next free port if the preferred port is already in use.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number(env.VITE_PORT) || 5175;
  const proxy = { '/api': { target: env.VITE_API_TARGET || 'http://localhost:4000', changeOrigin: false } };
  return {
    plugins: [react()],
    server: { port, strictPort: false, proxy },
    preview: { port, strictPort: false, proxy },
  };
});
