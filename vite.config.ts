import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  // The SSR bundle (prerender only) inlines gsap: its ESM subpaths do not load in plain Node.
  ssr: { noExternal: ['gsap'] },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // three, R3F and postprocessing stay together in the lazy BeamScene chunk (splitting
        // postprocessing out causes a circular chunk + TDZ error, "Cannot access X before init").
        // GSAP and Lenis are imported after first paint and share one chunk.
        manualChunks: (id: string) => {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-vendor'
          if (id.includes('node_modules/three') || id.includes('@react-three') || id.includes('postprocessing')) return 'three-vendor'
          if (id.includes('node_modules/gsap') || id.includes('node_modules/lenis') || id.includes('@gsap')) return 'motion-vendor'
        },
      },
    },
  },
})
