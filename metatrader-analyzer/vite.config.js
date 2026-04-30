import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules/echarts') || id.includes('echarts-for-react')) {
            return 'echarts'
          }
          if (id.includes('node_modules/react') || id.includes('node_modules/zustand') ||
              id.includes('node_modules/framer-motion') || id.includes('node_modules/date-fns') ||
              id.includes('node_modules/react-router')) {
            return 'vendor'
          }
        },
      },
    },
  },
})
