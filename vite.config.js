import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' makes the built app work from any folder or sub-path (Netlify, GitHub Pages, a USB folder...).
export default defineConfig({
  base: './',
  plugins: [react()],
})
