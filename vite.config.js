import './verify.mjs'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'
export default defineConfig({
  server: {
    fs: {
      allow: [
        process.cwd(),
        resolve('../workforge-owners/surface/src'),
        resolve('../workforge-owners/cognitionforge/src'),
        resolve('../workforge-owners/fieldnote/src'),
      ],
    },
  },
})
