import babel from '@rolldown/plugin-babel'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const DEFAULT_API_PROXY_TARGET = 'http://localhost:3000'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const configuredTarget = env.API_PROXY_TARGET
  const hasTarget = configuredTarget !== undefined && configuredTarget !== ''
  const apiProxyTarget = hasTarget ? configuredTarget : DEFAULT_API_PROXY_TARGET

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
      proxy: {
        '/api': apiProxyTarget,
      },
    },
  }
})
