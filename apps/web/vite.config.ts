import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/koreshok/',
  server: {
    port: 5173,
  },
});
