import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'

// Sync process.cwd() with realpath so Windows junctions (e.g. "Semoga Bridal (1.1)" -> "Semoga Bridal (1.4)")
// don't break Vite's internal relative path resolution in esbuildOutputFromId
try {
  const realCwd = fs.realpathSync(process.cwd())
  if (process.cwd() !== realCwd) {
    process.chdir(realCwd)
  }
} catch (_) {}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 3000,
    open: false,
    allowedHosts: true,
    fs: {
      strict: false,
      allow: ['..']
    }
  }
})

