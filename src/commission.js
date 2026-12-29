import { digest } from './review.js'
const labels = {
  tool: 'Assistant and version, if known',
  request: 'What you actually sent',
  original: 'First response or file contents',
  follow: 'Your revision request',
  revised: 'Revised response or file contents',
  prediction: 'Before testing, what should happen?',
  observed: 'What happened, including any help or failed test?',
  transfer: 'New task, test result and first obstacle',
}
const keys = Object.keys(labels)
export function packet(a, entries) {
  if (
    !entries ||
    Object.keys(entries).length !== keys.length ||
    keys.some(
      (k) => typeof entries[k] !== 'string' || entries[k].length > 100000,
    )
  )
    throw Error('Invalid fields')
  return {
    schema: 'workforge/commission/1',
    chapter: a.id,
    revision: a.practice.version,
    entries,
    origin: 'Learner report · unverified',
    accepted: false,
  }
}
export async function recover(a, raw) {
  if (raw.length > 3000000) throw Error('Too large')
  const x = JSON.parse(raw),
    body = packet(a, x.body.entries)
  if (
    JSON.stringify(body) !== JSON.stringify(x.body) ||
    (await digest(JSON.stringify(body))) !== x.sha256
  )
    throw Error('Changed or wrong chapter')
  return body.entries
}
