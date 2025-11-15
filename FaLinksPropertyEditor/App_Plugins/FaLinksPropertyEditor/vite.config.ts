import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: {
        'faicon-property-editor': './src/faicon-property-editor.ts',
        'faicon-picker-modal': './src/faicon-picker-modal.ts'
      },
      formats: ['es']
    },
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      external: [/^@umbraco/]
    }
  }
});
