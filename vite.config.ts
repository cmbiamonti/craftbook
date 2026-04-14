import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src/renderer/src'),
    },
  },

  // Root è src/renderer — contiene index.html
  root: path.resolve(__dirname, 'src/renderer'),

  publicDir: path.resolve(__dirname, 'src/renderer/public'),

  build: {
    outDir:      path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(__dirname, 'src/renderer/index.html'),
    },
  },

  server: {
    port:       5173,
    strictPort: true,
    host:       '127.0.0.1',
  },

  base: './',
})