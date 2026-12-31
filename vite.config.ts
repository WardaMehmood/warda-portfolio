import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative links work under github.io/<repository>/ and on a domain of its own.
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
});
