import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// No build (e no `npm run preview`, que serve o build), o app vai para o GitHub Pages em /prototype-gingaia/; no dev,
// fica na raiz.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/prototype-gingaia/' : '/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  // Abre na rede local, para testar no celular pelo IP do computador.
  server: { host: true },
}))
