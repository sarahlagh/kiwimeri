import { lingui } from '@lingui/vite-plugin';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import path from 'path';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig, mergeConfig } from 'vite';
import { defineConfig as vitestDefineConfig } from 'vitest/config';

// https://vitejs.dev/config/
const viteConfig = defineConfig({
  optimizeDeps: {
    esbuildOptions: {
      target: 'esnext'
    }
  },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 1050,
    rollupOptions: {
      treeshake: {
        moduleSideEffects: [
          { test: /^src\/core\/infra\/polyfills/, sideEffects: true }
        ]
      }
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src/'),
      '@@': path.resolve(import.meta.dirname, 'test/')
    }
  },
  plugins: [
    react(),
    lingui({ macroTransform: true }),
    babel({
      presets: [reactCompilerPreset()]
    })
  ]
});
if (process.env.ANALYZE) {
  viteConfig.plugins?.push(
    visualizer({
      filename: 'dist/stats.html',
      gzipSize: true,
      open: true
    })
  );
}

const vitestConfig = vitestDefineConfig({
  test: {
    reporters: process.env.GITHUB_ACTIONS
      ? ['github-actions']
      : ['default', 'html'],
    coverage: {
      enabled: true,
      reporter: ['json', 'lcov'],
      exclude: [
        'test/**',
        'src/core/infra/capacitor/**',
        'src/core/infra/polyfills/**',
        'src/core/logs/**',
        'src/dev/**',
        'src/locales/**'
      ]
    },
    env: {
      TEST: 'true'
    },
    globalSetup: ['./test/_setup/globalSetup.ts'],
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['test/unit/**/*.{test,spec}.{ts,tsx}'],
          globals: true,
          environment: 'jsdom',
          setupFiles: [
            './test/_setup/unit.setupMocks.ts',
            './test/_setup/unit.setupTests.ts'
          ]
        }
      },
      {
        extends: true,
        test: {
          name: 'e2e-drivers',
          include: ['test/e2e-drivers/**/*.{test,spec}.{ts,tsx}'],
          globals: true,
          environment: 'jsdom',
          setupFiles: ['./test/_setup/unit.setupTests.ts']
        }
      },
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['test/browser/**/*.{test,spec}.{ts,tsx}'],
          setupFiles: ['./test/_setup/browser.setupTests.ts'],
          browser: {
            enabled: true,
            provider: playwright(),
            // https://vitest.dev/config/browser/playwright
            instances: [{ browser: 'chromium' }]
          }
        }
      },
      {
        extends: true,
        test: {
          name: 'native',
          include: ['test/native/**/*.{test,spec}.{ts,tsx}'],
          globals: true,
          environment: 'jsdom',
          setupFiles: ['./test/native/native.setupMocks.ts']
        }
      }
    ]
  }
});

export default mergeConfig(viteConfig, vitestConfig);
