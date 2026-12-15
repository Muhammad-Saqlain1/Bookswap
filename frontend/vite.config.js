// Vite config: React + Tailwind. The frontend runs on its own port (5173 in dev).
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Forward /api calls to the Hono backend (port 3000). `vite preview` reuses this proxy.
    proxy: { '/api': 'http://localhost:3000' },
  },
});
