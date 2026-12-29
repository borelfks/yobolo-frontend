import { realpathSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  resolve: {
    // Le vrai nom du dossier (« C:\… ») : sous Windows, un terminal ouvert en « c:\… »
    // (VS Code) donnait aux fichiers importés par « @/ » un autre chemin que les
    // autres ; le build comptait alors React deux fois, et le React Compiler lisait
    // la mauvaise copie : « Cannot read properties of null (reading 'useMemoCache') »
    // sur toutes les pages du build (constaté le 2026-12-04 ; invisible en
    // développement et sous Linux).
    alias: { '@': realpathSync.native(fileURLToPath(new URL('./src', import.meta.url))) },
  },
  // Les pages sont chargées à la demande : sans cette liste, Vite découvre ces
  // bibliothèques en cours de navigation, refait sa pré-compilation et sert
  // deux copies de React (« Invalid hook call »).
  optimizeDeps: {
    include: [
      'libphonenumber-js/min',
      'pdfjs-dist',
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'lucide-react',
      'recharts',
      'sonner',
      'clsx',
      'tailwind-merge',
      'class-variance-authority',
      'react-hook-form',
      'zod',
      '@hookform/resolvers/zod',
      'i18next',
      'react-i18next',
      '@tanstack/react-query',
      '@tanstack/react-router',
      '@tanstack/react-table',
      'radix-ui',
      'cmdk',
      'axios',
      'date-fns',
      'date-fns/locale',
    ],
  },
})
