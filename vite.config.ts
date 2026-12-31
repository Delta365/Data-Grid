import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  // Relative addresses, so the built page works from any folder.
  base: './',
  // "npm run build:one-file" puts the whole demo in a single page that is easy to share.
  plugins: [react(), tailwindcss(), mode === 'one-file' && viteSingleFile()],
  test: { include: ['tests/unit/**/*.test.ts'] },
}))
