import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  json: { stringify: true }, // browsers read a large JSON.parse string faster than the same data as code
  build: {
    chunkSizeWarningLimit: 2500, // nearly all of this is the data, which the page always needs
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'data', test: /generated/ }] } } }, // lets code and data download side by side
  },
})
