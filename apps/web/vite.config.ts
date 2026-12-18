import { defineConfig, loadEnv, type ProxyOptions } from 'vite'
import babel from '@rolldown/plugin-babel'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'

const API_PROXY_PATH = '/api'

const CSS_FILE_PATTERN = /\.css$/

const I18N_INIT_FILE_PATTERN = /[\\/]shared[\\/]i18n[\\/]i18n\.ts$/

const WEB_SOURCE_PATTERN = /[\\/]web[\\/]src[\\/]/

const MODULE_SIDE_EFFECTS = [
  { test: CSS_FILE_PATTERN, sideEffects: true },
  { test: I18N_INIT_FILE_PATTERN, sideEffects: true },
  { test: WEB_SOURCE_PATTERN, sideEffects: false },
]

export default defineConfig(({ mode }) => {
  const { API_URL: apiUrl } = loadEnv(mode, '.', '')
  const proxy: Record<string, ProxyOptions> = {}

  if (apiUrl) {
    proxy[API_PROXY_PATH] = { target: apiUrl, ws: true }
  }

  return {
    plugins: [
      tanstackRouter({
        target: 'react',
        routesDirectory: './src/app/routes',
        generatedRouteTree: './src/app/route-tree.gen.ts',
        autoCodeSplitting: true,
        routeFileIgnorePattern: '\\.spec\\.',
      }),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
    ],
    resolve: {
      tsconfigPaths: true,
    },
    build: {
      cssTarget: 'esnext',
      cssCodeSplit: false,
      rolldownOptions: {
        treeshake: { moduleSideEffects: MODULE_SIDE_EFFECTS },
      },
    },
    server: {
      port: 5173,
      proxy,
    },
  }
})
