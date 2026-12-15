import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Uses relative base so it works cleanly on GitHub Pages (user or project repo) and Vercel
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
})
