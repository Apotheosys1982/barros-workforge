import { blocked } from '../../workforge-owners/cognitionforge/src/response-policy.js'
import { MODEL } from '../../workforge-owners/fieldnote/src/model.js'
import { phoneModel } from '../../workforge-owners/fieldnote/src/phone-model.js'
import files from '../../workforge-owners/fieldnote/src/qwen-assets.json' with { type: 'json' }
import { executive } from '../../workforge-owners/cognitionforge/src/executive.js'
export const profiles = { cpu: phoneModel, gpu: MODEL }
let worker,
  release,
  pending,
  generation = 0
export const state = { phase: 'Off', profile: 'cpu', events: [] }
const change = (phase, detail = {}) => {
  state.phase = phase
  state.events.push({ phase, at: Date.now(), ...detail })
  window.dispatchEvent(new Event('intelligence'))
}
export async function inventory() {
  const { quota = 0, usage = 0 } = await navigator.storage.estimate()
  const free = quota - usage
  let cpu = 0,
    gpu = 0
  try {
    const folder = await (
      await navigator.storage.getDirectory()
    ).getDirectoryHandle('cache')
    cpu = (await (await folder.getFileHandle(phoneModel.file)).getFile()).size
  } catch (e) {
    if (e.name !== 'NotFoundError') throw e
  }
  const keys = await caches.keys()
  for (const [name, [size]] of Object.entries(files)) {
    const store =
      MODEL.caches[
        name === 'wasm' ? 1 : name === 'mlc-chat-config.json' ? 0 : 2
      ]
    if (
      keys.includes(store) &&
      (await caches.match(name === 'wasm' ? MODEL.lib : MODEL.base + name, {
        cacheName: store,
      }))
    )
      gpu += size
  }
  const adapter = await navigator.gpu?.requestAdapter().catch(() => null)
  return {
    free,
    cpu,
    gpu,
    eligible: {
      cpu: !!navigator.storage.getDirectory && !!globalThis.WebAssembly,
      gpu: !!adapter?.features.has('shader-f16'),
    },
  }
}
export function stop(reason = 'Off') {
  generation++
  worker?.terminate()
  worker = null
  pending?.(null)
  pending = null
  release?.()
  release = null
  change(reason)
}
export function start(profile, action) {
  if (worker || release || !profiles[profile]) return
  const turn = ++generation
  change('Checking device')
  navigator.locks
    .request('workforge:inference', { ifAvailable: true }, async (lock) => {
      if (turn !== generation) return
      if (!lock) return change('Another tab owns local AI')
      const held = new Promise((resolve) => (release = resolve))
      state.profile = profile
      try {
        if (action === 'remove') {
          if (profile === 'gpu')
            await Promise.all(MODEL.caches.map((k) => caches.delete(k)))
          else
            try {
              await (
                await (
                  await navigator.storage.getDirectory()
                ).getDirectoryHandle('cache')
              ).removeEntry(phoneModel.file)
            } catch (e) {
              if (e.name !== 'NotFoundError') throw e
            }
          if ((await inventory())[profile] !== 0)
            throw Error('Could not confirm removal')
          return stop('Removed')
        }
        const info = await inventory(),
          size = profiles[profile].size
        if (action === 'download' && info[profile === 'cpu' ? 'gpu' : 'cpu'])
          throw Error(
            'Remove the other profile before downloading a new model.',
          )
        if (!release || turn !== generation) return
        if (
          !info.eligible[profile] ||
          info.free < size - info[profile] + 134217728
        )
          throw Error('Insufficient storage or device support')
        if (action === 'cache' && info[profile] !== size)
          throw Error('Incomplete cache. Explicit download required.')
        if (action === 'download' && info[profile] === size)
          throw Error('Already stored. Use cache verification.')
        if (!['cache', 'download'].includes(action))
          throw Error('Unknown operation')
        const active = (worker = new Worker(
          profile === 'cpu' ? '/phone-worker.js' : '/worker.js',
        ))
        active.onerror = () =>
          stop('Worker failed. Check browser support and retry.')
        active.onmessage = ({ data }) => {
          if (worker !== active) return
          const { type, answer, ...metrics } = data
          if (type === 'error')
            return stop(data.message.replaceAll('Fieldnote', 'WorkForge'))
          if (type === 'progress')
            return change(
              (data.warm ? 'Verifying ' : 'Loading ') + data.percent + '%',
            )
          if (type === 'init') return change('Initializing')
          if (type === 'ready') {
            if (
              data.id !== profiles[profile].id ||
              data.sha !== profiles[profile].sha ||
              data.total !== size
            )
              return stop('Unexpected model identity')
            return change('Ready', metrics)
          }
          if (['done', 'empty', 'length'].includes(type)) {
            change('Ready', { type, ...metrics })
            pending?.(type === 'done' ? answer : null)
            pending = null
          }
        }
        change(
          action === 'cache'
            ? 'Verifying stored files'
            : 'Acquiring verified files',
        )
        active.postMessage({
          type: 'load',
          allow: action === 'download',
          start: Date.now(),
        })
        await held
      } catch (e) {
        if (turn === generation) stop(e.message)
      }
    })
    .catch(() => stop('Browser lock unavailable'))
}
const generate = (q) =>
  new Promise((resolve) => {
    if (!worker || state.phase !== 'Ready' || pending) return resolve(null)
    change('Generating')
    pending = resolve
    worker.postMessage({ type: 'generate', q })
  })
const run = executive({
  context: {
    run: ({ task }) => ({
      version: 1,
      kind: 'chat',
      recent: task.recent.slice(-2),
      message: task.message,
      evidence: [],
      preferences: [],
      constraints: [],
      objective: task.context,
      application: {
        identity: 'You are the WorkForge learning mentor.',
        capabilities: 'Explain the supplied method in plain language.',
        scope: 'No tools or authority. Say when unsure.',
        localAI: 'Local draft only.',
      },
    }),
  },
  explain: {
    model: true,
    dialogue: true,
    run: async ({ deps, ask }) => await ask(deps.context),
  },
})
export async function interpret(message, context, recent = []) {
  const { results, trace } = await run(
    { message, context, recent },
    [{ id: 'context' }, { id: 'explain', needs: ['context'] }],
    { generate },
  )
  const answer = results.explain
  return {
    trace,
    answer:
      typeof answer === 'string' &&
      answer.trim() &&
      !blocked(answer) &&
      !/<(?:script|think)|\b(?:approved|sent|executed) (?:your|the) (?:order|email|request)/i.test(
        answer,
      )
        ? answer
        : null,
  }
}
