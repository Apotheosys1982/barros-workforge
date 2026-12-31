import { guideCache } from './brand/guide-cache.mjs'
import './verify.mjs'
import { entryPage } from './brand/entry-page.mjs'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'
export default defineConfig({
  plugins: [
    guideCache(),
    {
      name: 'workforge-public-entry',
      transformIndexHtml: { order: 'pre', handler: entryPage },
    },
  ],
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
