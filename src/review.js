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
