import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const proxy = (prefix, port) => ({ target: `http://localhost:${port}`, rewrite: (p) => p.replace(prefix, '') });
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api/emp': proxy('/api/emp', 3001), '/api/att': proxy('/api/att', 3002) } },
});
