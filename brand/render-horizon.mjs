// Reuse Fieldnote's owned line drawing without loading Studio on a cold visit.
// Run after owners.mjs when updating the inherited landscape.
import { createCanvas } from '@napi-rs/canvas'
import { writeFileSync } from 'node:fs'
import { landscape } from '../src/fieldnote.local.js'

const canvas = createCanvas(1020, 204)
Object.defineProperty(canvas, 'clientWidth', { value: 1020 })
globalThis.devicePixelRatio = 2
landscape(canvas)
writeFileSync('src/fieldnote-horizon.webp', canvas.toBuffer('image/webp', 86))
