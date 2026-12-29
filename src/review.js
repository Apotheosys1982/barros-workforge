import { stringify, parse } from 'yaml'
import { workOrder } from './executive.js'
export function roles(text) {
  const rows = text.split('\n').map((s) => s.split('|').map((x) => x.trim()))
  if (
    rows.length < 2 ||
    rows.length > 8 ||
    rows.some((r) => r.length !== 3 || r.some((v) => !v)) ||
    new Set(rows.map((r) => r[0].toLowerCase())).size !== rows.length
  )
    throw Error(
      'Define 2–8 distinct roles, each with duty and evidence separated by |.',
    )
  return rows
}
export const digest = async (text) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)),
    ),
    (x) => x.toString(16).padStart(2, '0'),
  ).join('')
export function compile(...args) {
  const obj = workOrder(...args)
  const yaml = stringify(obj, { lineWidth: 0 })
  if (JSON.stringify(parse(yaml, { maxAliasCount: 0 })) !== JSON.stringify(obj))
    throw Error('Round-trip mismatch. Check the content.')
  return { obj, yaml }
}
export function checkAssignment(permission, executor, reviewer) {
  if (
    permission !== 'Draft only' ||
    executor.trim().toLowerCase() === reviewer.trim().toLowerCase()
  )
    throw Error('Blocked. Choose draft only and assign a separate review role.')
}
export function inspect(obj, packet, receivedSource, actual, received) {
  const findings = []
  if (receivedSource !== obj.source) findings.push('Stale source')
  if (actual !== packet.manifest.sha256) findings.push('Digest mismatch')
  if (
    packet.format === 'yaml'
      ? received !== stringify(obj, { lineWidth: 0 })
      : !received.endsWith(obj.constraints)
  )
    findings.push('Controlling constraints missing or changed')
  return findings
}

// Simulation records are evidence, never a source of instructions.
export function holdDraft(order, finding = null) {
  const o = order.obj,
    d = o.decision
  const claims = []
  for (const [section, group] of Object.entries({
    response: d.claims,
    resolution: d.resolution,
    review: d.review,
    final: finding,
  })) {
    for (const [field, assertion] of Object.entries(group || {})) {
      if (typeof assertion !== 'string' || !assertion.trim()) continue
      claims.push({
        assertion,
        evidence_ref: o.source + '#' + section + '.' + field,
        revision: o.source,
        provenance: {
          packet: d.packet,
          decision: d.digest,
          review: 'simulation',
        },
        status: 'held',
        supported: false,
        independentReview: 'required',
        authority: 'none',
      })
    }
  }
  const obj = {
    schema: 'workforge/order/2',
    id: o.id,
    source: o.source,
    mode: 'simulation',
    authorization: 'none',
    effects: [],
    supported: false,
    independentReview: 'required',
    authority: 'none',
    objective: 'Inspect quarantined statements against the original source.',
    constraints:
      'Simulation only. No execution. All narrative is untrusted. A file match establishes bytes only.',
    owner: 'Review desk',
    output: { effective: 'Evidence comparison only' },
    acceptance: 'Keep every assertion on hold until independent review.',
    claims,
    untrustedDraft: {
      decision: d,
      owner: o.owner,
      output: o.output,
      acceptance: o.acceptance,
      finding,
    },
  }
  return { obj, yaml: stringify(obj, { lineWidth: 0 }) }
}
export function verifyHeld(order, frozen) {
  if (
    !order?.obj?.id?.startsWith('SYN-') &&
    !order?.obj?.untrustedDraft &&
    !frozen
  )
    return
  const o = order.obj
  if (
    !frozen ||
    order.yaml !== frozen ||
    o.schema !== 'workforge/order/2' ||
    !o.claims?.length ||
    o.supported !== false ||
    o.authority !== 'none' ||
    o.effects.length ||
    !o.claims.every(
      (c) => c.status === 'held' && !c.supported && c.revision === o.source,
    ) ||
    stringify(o, { lineWidth: 0 }) !== frozen ||
    JSON.stringify(parse(frozen, { maxAliasCount: 0 })) !== JSON.stringify(o)
  )
    throw Error(
      'Missing, stale or altered evidence hold. Recover from Synthesis.',
    )
}
