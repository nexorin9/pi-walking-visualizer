import { defineConfig } from 'vite';
import { resolve } from 'path';

/**
 * Vite Configuration for Pi Walking Visualizer
 * https://vitejs.dev/config/
 */
export default defineConfig({
  root: '.',
  publicDir: 'public',

  // Build configuration
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    sourcemap: true,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true
      }
    },
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        demo: resolve(__dirname, 'demo.html')
      },
      output: {
        manualChunks: {
          // Split large dependencies into separate chunks
          constants: ['src/constants.js'],
          analyzer: ['src/analyzer.js']
        }
      }
    }
  },

  // Dev server configuration
  server: {
    port: 5173,
    open: true,
    proxy: {
      // Proxy for future API integration
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  },

  // Resolve configuration
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },

  // Plugin configuration
  plugins: []
});
