import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  build: {
    lib: {
      entry: {
        main: path.resolve(__dirname, 'src/main/main.ts'),
        preload: path.resolve(__dirname, 'src/main/preload.ts'),
      },
      formats: ['cjs'],
    },
    outDir: 'dist-electron',
    emptyOutDir: true,
    rollupOptions: {
      external: [
        'electron',
        'better-sqlite3',
        'path',
        'fs',
        'os',
        'crypto',
        'url',
        'util',
        'events',
        'stream',
        'buffer',
        'child_process',
      ],
      output: {
        entryFileNames: '[name].js',
        format: 'cjs',
        exports: 'auto',
      }
    },
    target: 'node18',
    sourcemap: true,
    minify: false,
  },
  resolve: {
    alias: {
      '@main': path.resolve(__dirname, 'src/main'),
    }
  }
})