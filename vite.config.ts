import { defineConfig } from 'vitest/config'
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide'
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit'

export default defineConfig({
  base: '/crypto-lab-accumulator/',
  worker: { format: 'es' as const },
  plugins: [
    pyodideAssets(),
    pythonKit({ directory: 'python', fileName: 'accumulator-python-kit.zip', prefix: 'accumulator-python-kit' }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
})
