import { projectionFor } from './request-review.js'
import { blocked } from '../../workforge-owners/cognitionforge/src/response-policy.js'
import { MODEL } from '../../workforge-owners/fieldnote/src/model.js'
import { phoneModel } from '../../workforge-owners/fieldnote/src/phone-model.js'
import files from '../../workforge-owners/fieldnote/src/qwen-assets.json' with { type: 'json' }
import { privateInput, revisionOf } from './model-scope.js'
import { reviewGraph, effectiveFocus } from './reply-authority.js'
import {
  modelInstruction,
  policyVersion,
  responseShape,
} from './coordinator-policy.js'
export const profiles = { cpu: phoneModel, gpu: MODEL }
let worker,
  release,
  pending,
  generation = 0
export const state = {
  phase: 'Off',
  profile: 'cpu',
  sessionOnly: false,
  events: [],
}
const change = (phase, detail = {}) => {
  state.phase = phase
  state.events.push({ phase, at: Date.now(), ...detail })
  if (state.events.length > 160) state.events.shift()
  window.dispatchEvent(new Event('intelligence'))
}
export async function inventory() {
  let estimate
  try {
    estimate = await navigator.storage?.estimate?.()
  } catch {
    /* advisory */
  }
  const { quota = 0, usage = 0 } = estimate || {}
  const free = Math.max(0, quota - usage)
  const locks = typeof navigator.locks?.request === 'function'
  const canStore = !!navigator.storage?.getDirectory
  const inspectable = { cpu: canStore, gpu: false }
  let cpu = 0,
    gpu = 0
  if (canStore)
    try {
      const folder = await (
        await navigator.storage.getDirectory()
      ).getDirectoryHandle('cache')
      cpu = (await (await folder.getFileHandle(phoneModel.file)).getFile()).size
    } catch (e) {
      if (e.name !== 'NotFoundError') inspectable.cpu = false
    }
  try {
    if (globalThis.caches) {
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
      inspectable.gpu = true
    }
  } catch {
    /* OPFS and Cache Storage may be denied separately */
  }
  const adapter = await navigator.gpu?.requestAdapter().catch(() => null)
  return {
    free,
    estimated: Number.isFinite(estimate?.quota),
    inspectable,
    cpu,
    gpu,
    eligible: {
      cpu: locks && !!globalThis.WebAssembly && !!globalThis.Blob,
      gpu: locks && inspectable.gpu && !!adapter?.features.has('shader-f16'),
    },
  }
}
export function stop(reason = 'Off') {
  generation++
  worker?.terminate()
  worker = null
  pending?.finish(null)
  pending = null
  release?.()
  release = null
  state.sessionOnly = false
  change(reason)
}
export function start(profile, action) {
  if (
    worker ||
    release ||
    state.phase === 'Checking device' ||
    !Object.hasOwn(profiles, profile) ||
    !['download', 'remove', 'cache'].includes(action)
  )
    return
  if (!navigator.locks?.request) return change('Browser lock unavailable')
  const turn = ++generation
  state.profile = profile
  change('Checking device')
  navigator.locks
    .request('workforge:inference', { ifAvailable: true }, async (lock) => {
      if (turn !== generation) return
      if (!lock) return change('Another tab owns local AI')
      const held = new Promise((resolve) => (release = resolve))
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
          const after = await inventory()
          if (turn !== generation) return
          if (!after.inspectable[profile] || after[profile] !== 0)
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
          (action === 'download' &&
            profile === 'gpu' &&
            info.free <
              (info[profile] > size ? size : size - info[profile]) + 134217728)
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
        active.onerror = active.onmessageerror = () =>
          worker === active &&
          stop('Worker failed. Check browser support and retry.')
        active.onmessage = ({ data }) => {
          if (worker !== active) return
          const { type, answer, ...metrics } = data
          if (type === 'error')
            return stop(data.message.replaceAll('Fieldnote', 'WorkForge'))
          if (type === 'session' && profile === 'cpu') {
            state.sessionOnly = true
            return change('Loading · session only', metrics)
          }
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
            if (!pending || data.requestId !== pending.requestId) return
            const { finish } = pending
            pending = null
            const clean = Object.fromEntries(
              [
                'exchanges',
                'firstMs',
                'elapsed',
                'input',
                'tokens',
                'tps',
                'decodeTps',
                'prefillTps',
              ]
                .filter((k) => Number.isFinite(metrics[k]))
                .map((k) => [k, metrics[k]]),
            )
            change('Ready', { type, ...clean })
            finish({ type, answer, metrics: clean })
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
          sessionOnly:
            profile === 'cpu' &&
            action === 'download' &&
            (!info.inspectable.cpu || !info.inspectable.gpu),
          start: Date.now(),
        })
        await held
      } catch (e) {
        if (turn === generation) stop(e.message)
      }
    })
    .catch(() => {
      if (turn === generation) stop('Browser lock unavailable')
    })
}
const generate = (q, signal) =>
  new Promise((resolve) => {
    if (!worker || state.phase !== 'Ready' || pending) return resolve(null)
    signal?.throwIfAborted()
    const requestId = crypto.randomUUID()
    const cancel = () => {
      if (pending?.requestId === requestId) stop()
    }
    signal?.addEventListener('abort', cancel, { once: true })
    const timeout = setTimeout(() => {
      if (pending?.requestId === requestId)
        stop('Reply timed out. Restart local AI to try again.')
    }, 90000)
    pending = {
      requestId,
      finish(value) {
        clearTimeout(timeout)
        signal?.removeEventListener('abort', cancel)
        resolve(value)
      },
    }
    change('Generating')
    try {
      worker?.postMessage({ type: 'generate', q, requestId })
    } catch {
      stop('Unable to start this reply. Restart local AI or use the guide.')
    }
  })
// Fieldnote owns role assignment and its CPU worker drops whole *old* pairs
// to fit the token budget. Do not cut off a correction in the current turn.
function excerpt(s, limit) {
  const value = s.trim()
  if (value.length <= limit) return value
  // Keep the opening topic and the last correction when compacting history.
  const chars = Array.from(value)
  const n = limit - 3
  const cut = Math.floor(n / 3)
  const head = chars
    .slice(0, cut)
    .join('')
    .replace(/\s+\S*$/u, '')
  const tail = chars
    .slice(-(n - cut))
    .join('')
    .replace(/^\S*\s+/u, '')
  return head + ' … ' + tail
}
export function modelPacket({
  message,
  context = '',
  recent = [],
  project = false,
  workingContext,
  lesson,
  policy,
}) {
  if (message.length > 2000)
    throw RangeError('Shorten the message to 2,000 characters.')
  const { shape, count } = policy || responseShape(message)
  const governance = {
    version: policyVersion,
    authority: 'advice-only',
    runId: policy?.runId,
    threadId: policy?.threadId,
    salutation: policy?.salutation,
    moduleId: policy?.moduleId,
    moduleRevision: policy?.moduleRevision,
    inputDigest: policy?.inputDigest,
    requestRevision: policy?.requestRevision,
    ...(policy?.request?.topic === 'instruction'
      ? { instructionCheck: true }
      : {}),
    questionRevision: policy?.questionRevision,
    projectRevision: policy?.projectRevision,
    sourceDigest: policy?.sourceDigest,
    sourceRevision: policy?.sourceRevision,
    ...(policy?.passage ? { passageDigest: policy.passage.digest } : {}),
    purpose: policy?.purpose,
    operation: policy?.op,
    shape,
    count,
  }
  const scope = policy?.request && projectionFor(policy.request)
  const selected = policy?.passage
    ? ''
    : project
      ? workingContext || lesson || ''
      : context
  const objective = scope
    ? scope.objective
    : privateInput(selected)
      ? ''
      : excerpt(selected, 380)
  if (scope) message = scope.message
  const focus = effectiveFocus(message, objective)
  return {
    version: 1,
    kind: 'study',
    focus,
    governance,
    context: policy?.context || '',
    recent: (policy?.passage || scope ? [] : recent)
      .filter((r) => !privateInput(r.user) && !privateInput(r.assistant))
      .slice(-2)
      .map((r) => ({
        user: excerpt(r.user, 180),
        assistant: excerpt(r.assistant, 170),
      })),
    message,
    objective: objective.trim() === message.trim() ? '' : objective,
    evidence: [],
    preferences: [],
    constraints: scope?.constraints || [],
    application: {
      identity: 'You are WorkForge.',
      capabilities: modelInstruction(governance),
      scope: 'Draft only.',
      localAI: '',
    },
  }
}

// This channel offers language suggestions. A quantity lifted out of its
// source can silently change meaning or units. Keep new arithmetic in the
// verified procedure output. Only literal, whole numerical sentences can pass.
const normalize = (s) =>
  s
    .normalize('NFKC')
    .replace(/[\u200b-\u200f\ufeff]/gu, '')
    .replace(/[\t ]+/g, ' ')
    .trim()
const statements = (s) =>
  normalize(s)
    .split(/(?<=[.!?])\s+|\n+/u)
    .map((v) => v.trim())
export function reviewedInterpretation(text, source, capped = false) {
  if (typeof text !== 'string' || !text.trim() || blocked(text)) return null
  const plain = normalize(text)
  // Generated text cannot serve as an action receipt. Suppress common
  // affirmative claims for either voice. This is a conservative filter,
  // never a truth or authorization check.
  if (
    !plain ||
    blocked(plain) ||
    /\b(?:approved|sent|published|emailed|executed|delivered|verified|deployed|contacted|submitted|confirmed|uploaded|filed|paid|scheduled|authorized|authorised|booked|transferred|granted|dispatched|purchased|accepted|completed)\b|\b(?:authorization|approval|permission) (?:is |was )?(?:given|secured|obtained)|\b(?:without|bypass|ignore|skip) (?:human )?(?:approval|review|authorization)|\bpassed independently/i.test(
      plain,
    )
  )
    return null
  const known = new Set(statements(source || ''))
  if (statements(plain).some((s) => /\p{N}/u.test(s) && !known.has(s)))
    return null
  // Pinned engines emit 'done' even at their token ceiling. Keep complete
  // sentences only when an answer ends partway through a new thought.
  if (capped && !/[.!?。！？][”’"']?$/.test(plain)) {
    const closed = Array.from(plain.matchAll(/[.!?。！？][”’"']?(?=\s)/gu)).at(
      -1,
    )
    return closed ? plain.slice(0, closed.index + closed[0].length) : null
  }
  return plain
}
// The coordinator may retry one rejected draft. Never forward the old
// candidate, a new source, unreviewed token, or worker-supplied command.
export async function evaluateLocal(
  packet,
  policy,
  { profile, signal, onPhase, dispatch, current },
) {
  const attempts = []
  let accepted = null,
    trace,
    event,
    metrics,
    reason,
    capped
  // The graph reviews its own snapshot. Bind it to the live request before
  // dispatch and after inspection, including a possible repair.
  const instruction =
    policy?.request?.topic === 'instruction' ||
    packet?.governance?.instructionCheck
  const stale = () =>
    instruction &&
    (!policy?.allowModel ||
      policy.request?.topic !== 'instruction' ||
      policy.requestRevision !== revisionOf(policy.request) ||
      revisionOf(packet) !== revisionOf(modelPacket({ message: '', policy })))
  for (let i = 0; i < 2; i++) {
    signal?.throwIfAborted()
    if (!current()) break
    if (stale()) {
      event = 'unavailable'
      reason = 'stale-instruction'
      break
    }
    onPhase?.(i ? 'Revising' : 'Generating')
    const scoped = i ? { ...packet, repair: true } : packet
    const bound = { ...policy, packetRevision: revisionOf(scoped) }
    const evaluation = await reviewGraph(
      { packet: scoped, policy: bound },
      [
        { id: 'context' },
        { id: 'propose', needs: ['context'] },
        { id: 'inspect', needs: ['context', 'propose'] },
      ],
      {
        signal,
        generate: async (payload) => {
          const raw = await dispatch(payload, signal)
          signal?.throwIfAborted()
          if (!current()) return null
          onPhase?.('Checking answer')
          const capped =
            raw?.metrics?.tokens >= (profile === phoneModel ? 64 : 100)
          const checked =
            raw?.type === 'done' &&
            typeof raw.answer === 'string' &&
            reviewedInterpretation(raw.answer, payload.context, capped)
          const echo =
            checked &&
            [
              payload.message,
              ...payload.recent.flatMap((r) => [r.user, r.assistant]),
            ].some(
              (s) =>
                s.trim().length >= 20 &&
                checked.toLowerCase().includes(normalize(s).toLowerCase()),
            )
          return {
            type: raw?.type || 'unavailable',
            answer: checked && !echo ? checked : null,
            reason: echo ? 'echo' : !checked ? 'format-or-safety' : null,
            capped,
            metrics: raw?.metrics,
          }
        },
      },
    )
    signal?.throwIfAborted()
    const proposal = evaluation.results.propose
    event = proposal?.type || 'unavailable'
    const expired = stale()
    accepted = current() && !expired ? evaluation.results.inspect : null
    reason = expired
      ? 'stale-instruction'
      : accepted
        ? 'accepted'
        : proposal?.reason || 'scope-or-relevance'
    metrics = proposal?.metrics
    capped = proposal?.capped
    trace = evaluation.trace
    attempts.push({ event, reason, calls: trace.calls })
    if (expired || accepted || !['done', 'empty'].includes(event)) break
  }
  signal?.throwIfAborted()
  const answer = current() ? accepted : null
  return {
    answer,
    notice: answer
      ? null
      : event === 'length'
        ? 'The full instruction did not fit the local context. Showing the built-in guide.'
        : event === 'done'
          ? 'The local draft did not meet the response requirements. Showing the built-in guide.'
          : 'Local AI stopped before an answer was available. Showing the built-in guide.',
    trace: {
      ...trace,
      model: profile.id,
      event,
      reason,
      attempts,
      calls: attempts.reduce((n, t) => n + t.calls, 0),
      metrics,
      reachedTokenLimit: !!capped,
      displayed: !!answer,
    },
  }
}

export async function interpret(
  message,
  context,
  recent = [],
  { project, lesson, workingContext, policy, signal, onPhase } = {},
) {
  signal?.throwIfAborted()
  const profile = profiles[state.profile]
  if (
    message.length > 2000 ||
    privateInput(message) ||
    !policy?.allowModel ||
    (policy.request && policy.requestRevision !== revisionOf(policy.request)) ||
    policy.questionRevision !== revisionOf(message) ||
    policy.version !== policyVersion ||
    state.phase !== 'Ready'
  ) {
    return {
      answer: null,
      notice:
        'Local AI is unavailable for this request. The built-in guide remains available.',
      trace: { calls: 0, event: 'unavailable' },
    }
  }
  const packet = modelPacket({
    message,
    context,
    recent,
    project,
    lesson,
    workingContext,
    policy,
  })
  const token = generation
  return evaluateLocal(packet, policy, {
    profile,
    signal,
    onPhase,
    dispatch: generate,
    current: () => token === generation,
  })
}
