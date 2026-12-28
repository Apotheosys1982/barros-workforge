// Applied only after serve.mjs verifies the complete pinned owner tree.
// Refuse a changed build rather than guessing at a replacement anchor.
function once(source, anchor, replacement) {
  if (source.split(anchor).length !== 2)
    throw Error('Edition anchor changed: ' + anchor)
  return source.replace(anchor, () => replacement)
}
export function edition(id, key, bytes) {
  if (id === 'claims' && key === '/main.js') {
    const marker = 'className:"split detail"+(Al(a)?'
    return once(bytes.toString(), marker, '"data-wf-state":a.state,' + marker)
  }
  if (id === 'lex' && key === '/assets/index-BwNaP3wn.js')
    return once(
      bytes.toString(),
      'Lex 4i · 0.2.0 RC1',
      'Lex 4i · package 0.2.0-rc.2 · bf2611d',
    )
  if (id === 'fieldnote' && key === '/open.js') {
    // Keep transfer, institution, enrollment, edition and catalog coverage guards.
    const intent = String.raw`/\b(?:prereq\w*|corequisite|can i (?:take|enroll))\b/.test(r)`
    let s = once(
      bytes.toString(),
      'if(i&&!f&&!w)return',
      'if(i&&(!f||' + intent + ')&&!w)return',
    )
    s = once(s, '!b&&!w&&!f&&/', '!b&&!w&&(!f||' + intent + ')&&/')
    return once(
      s,
      ' (C or better in prerequisite courses, or equivalent)',
      ' (C or better in prerequisite courses, or equivalent). If a prerequisite is unmet, check with the college before enrolling. I cannot verify eligibility or an exception',
    )
  }
  return bytes
}
