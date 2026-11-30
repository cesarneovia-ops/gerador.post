import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  // O contrato compartilhado com a função fica em ../supabase/functions/_shared.
  server: { fs: { allow: ['..'] } },
});
