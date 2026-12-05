import { defineConfig, loadEnv } from 'vite'
import babel from '@rolldown/plugin-babel'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'

const API_PROXY_PATH = '/api'

export default defineConfig(({ mode }) => {
  const { API_URL: apiUrl } = loadEnv(mode, '.', '')
  const proxy: Record<string, string> = {}

  if (apiUrl) {
    proxy[API_PROXY_PATH] = apiUrl
  }

  return {
    plugins: [
      tanstackRouter({
        target: 'react',
        routesDirectory: './src/app/routes',
        generatedRouteTree: './src/app/route-tree.gen.ts',
        autoCodeSplitting: true,
      }),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
    ],
    resolve: {
      tsconfigPaths: true,
    },
    build: {
      cssTarget: 'esnext',
    },
    server: {
      port: 5173,
      proxy,
    },
  }
})
