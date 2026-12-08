// Configuración de los tests del front (npm test). Reusa la de Vite
// (plugins de React y Tailwind) y le suma lo de Vitest: los tests
// corren en jsdom, un navegador simulado en Node, sin abrir Chrome.
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
    },
  }),
)
