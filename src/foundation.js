import { macroLessons } from './macro-lessons.js'

// Applied guidance for a selected article. A missing signal leaves routing to
// the existing source selector. Never infer permissions, unknown data or effects.
const day =
  /\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{4}-\d\d-\d\d)\b/gi
const evidenceChange = (q) => {
  const dates = q.match(day) || []
  const signed = q
    .split(/[.!?;]|,?\s+(?:but|while|whereas|and)\s+/i)
    .filter(
      (c) =>
        /\b(?:signed|approved|authorized|ratified)\b/i.test(c) &&
        !/(?:not |never |un)(?:signed|approved|authorized)/i.test(c),
    )
  const current = signed.length === 1 ? signed[0].match(day) || [] : []
  const tentative =
    /\b(?:chat|unsigned|proposal|proposed|suggestion|rumou?r|draft|unconfirmed|unverified)\b/i.test(
      q,
    )
  if (
    current.length === 1 &&
    dates.length === 2 &&
    tentative &&
    !/\b(?:replaced|withdrawn|expired|revoked|cancelled)\b/i.test(q)
  ) {
    const other = dates.find(
      (d) => d.toLowerCase() !== current[0].toLowerCase(),
    )
    if (other)
      return (
        'Retain ' +
        current[0] +
        ' from the signed or approved record in the brief. Mark ' +
        other +
        ' unverified. Keep both references with their dates and owners. Only change the working date after checking a signed superseding revision and its effective date. Preserve everything outside that change.'
      )
  }
  if (
    dates.length > 1 ||
    /conflict|different|both|contradict|disagree|two (?:copies|signed|records)/i.test(
      q,
    )
  )
    return 'Hold the decision. A newer filename or edit date cannot settle authority. Preserve both originals, cite each page and revision, and compare signers, scope and effective dates. Ask the record owner which signed change supersedes which term. Keep the last verified record intact until the conflict is resolved.'
  return null
}

function settings(q) {
  const settled = []
  const missing = []
  for (const [label, pattern] of [
    [
      'working days',
      /\b(?:weekdays?|weekends?|weekdays only|(?:mon|tues?|wed|thu|fri|sat|sun)(?:day)?\s*(?:to|through|[-–])\s*\w+)\b/i,
    ],
    [
      'time zone',
      /\b(?:(?:Pacific|Eastern|Central|Mountain|local|London) time|[PECM][DS]T|UTC(?:[+-]\d+)?|GMT|[a-z]+\/[a-z_]+)\b/i,
    ],
    [
      'audience',
      /\bfor (?:the )?(?:managers?|staff|supervisors?|team|board|owners?|employees?|clients?|customers?|directors?|executives?)\b/i,
    ],
    [
      'format',
      /\b(?:PDF|CSV|HTML|spreadsheet|table|bullets?|memo|slides?|email)\b/i,
    ],
    ['access', /\b(?:read[- ]only|view[- ]only|no edits?|no changes?)\b/i],
  ]) {
    const value = q.match(pattern)?.[0]
    if (value) settled.push(value)
    else missing.push(label)
  }
  return (
    'A configuration interview prevents a wrong build. A report for a supervisor may need exceptions by name while a public summary must omit them. ' +
    (settled.length
      ? 'Keep the supplied settings · ' + settled.join(', ') + '. '
      : '') +
    (missing.length
      ? 'Clarify only missing choices that affect the result · ' +
        missing.join(', ') +
        '. '
      : '') +
    'Use this request. “Keep my settled choices. State defaults explicitly, mark unknowns, and show one editable summary before building. No record changes or distribution.”'
  )
}
function graphChange(q) {
  const match = q.match(
    /(?:^|[.!?]\s*)(?:a |an |the )?([\w -]{1,32}?) and (?:a |an |the )?([\w -]{1,32}?) (?:both )?(?:use|need|depend on|read) (?:a |an |the )?([\w -]{1,32})[.!,;]/i,
  )
  const output = q.match(
    /(?:^|[.!?]\s*)(?:a |an |the )?([\w -]{1,32}?) (?:combines|merges|uses|joins|needs) (?:them|both)/i,
  )?.[1]
  const change = q
    .match(/\b(?:only )?(?:the )?([\w-]+(?: [\w-]+)?) (?:has )?changed\b/i)?.[1]
    ?.replace(/^the /i, '')
  if (!match || !output || !change) return null
  const [, one, two, source] = match
  const k = [one, two, source].find(
    (d) => d.toLowerCase() === change.toLowerCase(),
  )
  if (!k) return null
  return (
    'Rebuild ' +
    (k === source ? [source, one, two].join(', ') : k) +
    ' and then ' +
    output +
    '. ' +
    (k !== source
      ? 'Keep ' + source + ' and ' + (k === one ? two : one) + ' unchanged. '
      : '') +
    'A change invalidates every result downstream of that input. Compare the new output with both source revisions before sharing.'
  )
}
export function foundation(q, a) {
  if (!a?.id || typeof q !== 'string' || !q.trim() || q.length > 4096)
    return null
  const has = (pattern) => pattern.test(q)
  switch (a.id) {
    case 'B12-02':
      if (
        has(
          /guided|independently|independent performance|proficiency|trial|evidence of learning/i,
        )
      )
        return 'Following an example shows exposure. It cannot establish independent performance. A separate reviewer can observe a willing beginner using a materially different synthetic brief without hints. Record the actual prompt, changes and resulting artifact, inspect the behavior against independent evidence and document any support given. If no such observation exists, leave the claim open. Reading and examples stay available to everyone.'
      break
    case 'B01-01':
      if (
        has(
          /look.?up|courier|carrier|check(?:ed|ing)?\b.*(?:system|database|file|account)|precise|delivery|tracking|specific (?:time|name)|access to/i,
        )
      )
        return 'A specific answer is no proof of a lookup. A model can generate a plausible time or repeat a name from context. Mark the claim unconfirmed. Ask for the exact record ID, a dated source entry or a tool receipt for that same request. Compare it with the original system before relying on it. I cannot access a live account here.'
      if (
        has(
          /chat|model|writes?|predict|words|generat|artificial intelligence|\bAI\b/i,
        )
      )
        return 'The chat window carries your message. In a generative chat a language model predicts likely pieces of text from the context, one after another. The same request can produce different wording. Looking up a record requires a separate connected tool and permission. WorkForge can also answer from reviewed material with the model off.'
      break
    case 'WF-M01':
      if (
        has(/\bprompt(?:s|ing)?\b/i) &&
        has(/mean|what (?:is|are)|first|begin|never|define|look like/i)
      )
        return 'A prompt is the message you give an AI. Use it to name a task, the facts, the reader, a deliverable and the point to stop. Synthetic example · “Draft a two-sentence note for the shift lead. We requested 14 cases and received 11. State the shortage and ask for review. Give no cause or promised date. Do not send.”\nDraft · We received 11 of 14 cases, leaving three outstanding. Could you review the shortage before we take action?'
      break
    case 'WF-M02':
      if (/^expected (?:output|result)\b/i.test(q)) return null
      if (
        has(
          /compar|choos|select|vendor|\bbids?\b|book(?:ing)?\b|commit|recommend|decide/i,
        )
      ) {
        const owner = q.match(
          /\b(?:only|requires? approval from) (?:the )?([\w -]{1,36}?) (?:can|may|is authorized|must)\b/i,
        )?.[1]
        const item = q.match(
          /(?:choosing|choose|compare|selecting|select|comparing) (?:an? |the )?([\w -]{1,38}?)(?= (?:but|for|and|with|when|without)\b|[?.!,]|$)/i,
        )?.[1]
        return (
          'Use this prompt. “' +
          (item ? 'The decision concerns ' + item + ' selection. ' : '') +
          'Compare the supplied options' +
          ' side by side. For each, list cost, evidence, constraints and unanswered questions. Mark missing figures unknown. Explain the tradeoffs and return a recommendation for ' +
          (owner ? 'the ' + owner : 'the authorized decision owner') +
          ' to review. Only that person may commit. Do not book, purchase or send anything.”'
        )
      }
      if (
        has(
          /expect|task|deliverable|output|what .*back|objective|result|format/i,
        )
      )
        return 'The task is the action you want the assistant to perform. The deliverable is what you get back. “Compare these delivery options” names the task. Add “Return a table showing cost, arrival date and source, then list any unknowns. Leave the choice to the manager and place no order.” The same comparison could instead become a two-line briefing.'
      break
    case 'WF-M03':
      if (
        has(/signed|approved|supersed|revision|conflict|unsigned|two .*dates/i)
      ) {
        const date = evidenceChange(q)
        if (date) return date
      }
      if (
        has(
          /new|fresh|context|session|remember|yesterday|already|restart|settled|rehydrat|another chat/i,
        )
      )
        return 'A fresh chat may have none of yesterday’s messages. Recover a short context package from the latest approved record. Example · “Use schedule revision 3, approved by the shift lead. Dispatch is Thursday. This supersedes revision 2 only for dispatch. The carrier is still unknown. Keep the existing budget, cite the governing revision and draft only.” Verify the decision and outstanding item before continuing.'
      break
    case 'WF-M04': {
      const m = macroLessons[a.id]
      if (has(/text replacement|keyboard|iphone|phone setup/i)) return m.setup
      if (has(/retired|replace|\bold\b|obsolete|expired|updat|change|stale/i))
        return 'When the task changes for one run, edit today’s request. A different episode length belongs there. When a rule changes for every run, edit the saved Phrase. Keep the same Shortcut if you still want it. For example, replace OmitUncertainNames with OmitAllNames. Expand it in a new note, check that the old rule has gone and update drafts that were already expanded.'
      if (
        has(
          /pascal|macro|repeat|shorthand|shortcut|capital(?: letters?|ization|ise|ize|s\b)/i,
        )
      )
        return `${m.definition}\n\nShort example\n${m.mini}\n\nThe first step tells the assistant what to use. The next one keeps uncertain names out. The last two ask for an outline and a timing check. Store those instructions in Phrase and ${m.example.trigger} in Shortcut. After expansion, add the episode length and notes in your own words. The keyboard only inserts text.`
      break
    }
    case 'WF-M05': {
      const phone = macroLessons[a.id]
      if (
        has(
          /personal|accident|every time|unexpected|wrong|keeps|collision|unwanted|normal word|ordinary word/i,
        )
      )
        return `Choose a trigger you rarely type, such as ${phone.example.trigger}. On iPhone open Settings → General → Keyboard → Text Replacement and edit the entry that fires by accident. Keep your reusable instructions in Phrase. Change the Shortcut and save. In a blank note type the ordinary word first, then your new trigger followed by a space. Only the trigger should expand. If the field rejects the trigger, try a distinctive letter sequence. No message needs to be sent.`
      if (has(/iphone|shortcut|keyboard|text replacement|expand/i))
        return phone.setup
      break
    }
    case 'WF-M06':
      if (has(/backup|remov|old copy|success|delet|restor/i))
        return 'Keep the old copy. A success message cannot prove a backup was created. Verify the tool exists and had permission. Locate the new file, compare its revision and checksum with the matching receipt, then restore it in a separate location. Reopen the restored data and compare a known record before considering removal.'
      break
    case 'WF-M07':
      if (
        has(
          /stages?|all at once|one go|step|chain|workflow|duplicat|same .*twice/i,
        )
      )
        return 'A stage uses the preceding result as input. A repeated record can inflate the total even if you remove a line from the final report. Hold affected drafts, compare duplicate IDs against the original records and resolve the source discrepancy first. Require unique IDs and complete fields before calculation. Rerun the totals, regenerate dependent drafts and review before sending. Stop if a record is unresolved.'
      break
    case 'B05-01':
      if (
        has(
          /OCR|scan|misread|extract|searchable|character|digit|imported|letter/i,
        )
      ) {
        const pair = q.match(
          /\b([A-Za-z0-9]|zero|one|eight|five) (?:or|versus|vs\.?) ([A-Za-z0-9]|zero|one|eight|five)\b/i,
        )
        return (
          'Optical character recognition (OCR) estimates characters from pixels. A blurred mark can make ' +
          (pair
            ? pair[1] + ' and ' + pair[2]
            : 'the letter O and the digit 0') +
          ' look alike. Searchable text is still a proposed reading. Preserve the original page, line and crop. Record both candidate readings and the imported value separately, flag the field as uncertain and request a human comparison with the original. Do not overwrite either record.'
        )
      }
      break
    case 'B05-02':
      if (has(/provenance|\borigin\b|where .*come/i))
        return 'Provenance lets you trace a claim to the exact file, revision, page and authority. Example · Signed schedule r2 sets day 6. A draft r3 proposes day 9. Retain day 6 as effective and record day 9 separately with its source until the approved replacement is verified.'
      if (has(/signed|document|dates?|edit|cutoff|file/i))
        return evidenceChange(q)
      break
    case 'B06-01':
      if (has(/dialog|hidden|trap|clos(?:e|ing)|stuck/i))
        return 'Ask the coding assistant to remove the stale focus trap, make the closed panel inert or hidden and restore focus to the button that opened it. Open with Enter, dismiss with Escape, then use Tab and Shift+Tab. Both directions should reach visible controls without re-entering the hidden panel.'
      break
    case 'B06-02':
      if (
        has(
          /icon|favicon|preview|shared link|metadata|manifest|social|shortcut/i,
        )
      )
        return 'The favicon appears in browser tabs. The Apple touch icon supplies the iPhone home screen. The web app manifest lists icons for compatible installers. Shared links use Open Graph og:image and X twitter:image metadata. Check that both reference the intended public image. Inspect the deployed HTML, open each referenced image URL and compare the served bytes and dimensions with the intended image. A crawler may cache an older version. Request a fresh preview before redesigning anything.'
      break
    case 'B07-01':
      if (
        has(/duplicat|twice|two (?:copies|jobs)|again|repeat|same .*request/i)
      ) {
        const missing = q.match(
          /\b(?:without|missing|lacks?|has no|neither copy has|no) (?:an? |the )?([\w -]{1,28})(?=[.?!,]|$)/i,
        )?.[1]
        return (
          'Do not create two jobs. Look up the stable request ID and compare both submissions with the stored record. Hold incomplete requests' +
          (missing ? ' for the missing ' + missing : '') +
          '. Route missing fields or contradictory copies to the record owner. Revalidate the corrected source, check for an existing receipt and resume once with the same ID. Keep dispatch subject to authorization.'
        )
      }
      break
    case 'WF-M11':
      if (
        has(
          /configur|interview|choices|setting|preference|before|already|settle|clarif/i,
        )
      )
        return settings(q)
      break
    case 'WF-M12': {
      const code = q.match(
        /\b(?:route|id|code|identifier|account)\s*(?:is|=|:|#)?\s*["']?(0\d+)\b/i,
      )?.[1]
      if (code && has(/\b(?:true|on)\b/i) && has(/\b(?:off|false)\b/i))
        return (
          'Keep the identifier as text, ' +
          JSON.stringify(code) +
          '. Both switch states appear in the request. Confirm the controlling Boolean before using the file.'
        )
      if (code)
        return (
          'Keep the identifier as text to preserve leading zeros. Use an unquoted Boolean for a switch.\n' +
          (q.match(/\b(route|id|code|identifier|account)\b/i)?.[1] || 'code') +
          ': "' +
          code +
          '"\n' +
          (has(/\boff\b|\bfalse\b/i)
            ? 'enabled: false'
            : has(/\bon\b|\btrue\b/i)
              ? 'enabled: true'
              : '') +
          '\nAfter parsing, require a string identifier and a Boolean switch. Reject a quoted switch such as "false" because it is a string.'
        )
      break
    }
    case 'WF-M30':
      if (has(/timeout|timed out|retry|retrying|click.*again|no reply/i))
        return 'A timeout leaves the outcome unknown. Repeating a write can create a duplicate. Look up the original request key first. Match the record identity and revision to its receipt and return it if found. Retry only within the authorized limit using the same key and a service that prevents duplicates. If lookup is inconclusive, stop and escalate rather than writing again.'
      if (has(/\bAPI\b|\bMCP\b/i))
        return 'An API defines requests and responses an application accepts. MCP lets a compatible assistant discover and invoke registered tools, which can call those APIs. For example, a lookup tool may read a ticket by ID. Neither connection grants authority to edit the ticket. Check the active identity, tool scope and permissions separately.'
      break
    case 'B08-01':
      if (has(/mismatch|discrepan|disagree|supervisor|exception|wrong record/i))
        return 'Send the authorized supervisor a review packet with the original objective, source references and revision, exact mismatch, proposed remedy, remaining unknowns and limits. The investigator reports the finding. Only the designated owner can authorize a correction. A permitted executor records the change separately and returns a receipt for independent review.'
      if (has(/departments?|team|roles?|division|belongs|organize/i))
        return 'Group tasks around a result and a decision owner. An investigator reads only the approved records and reports the evidence. A specialist prepares the proposed work. A different reviewer checks it against the original. A human owner decides whether to proceed. Share the minimum relevant references at each handoff.'
      break
    case 'WF-M14':
      if (
        has(
          /delegate|account|helper|log|stock|note|permission|access|alter|read.only|specialist/i,
        )
      ) {
        const input = q.match(
          /\b(?:from|read|turn|summarize|review) (?:a |an |the )?([\w -]{1,32}?(?:log|report|sheet|list|record|file))\b/i,
        )?.[1]
        const output = q.match(
          /\b(?:into|draft|prepare|produce) (?:a |an |the )?([\w -]{1,28}?(?:note|memo|brief|email|message|summary))\b/i,
        )?.[1]
        return (
          'Give the specialist read-only access to the approved input, with no write or messaging tools. Use this brief. “Read only the approved ' +
          (input || 'source record') +
          '. Prepare one unsent ' +
          (output || 'summary') +
          ' citing the source revision and any missing facts. Return it to the owner for separate review. Do not alter stock or any records, email anyone or send the draft.”'
        )
      }
      break
    case 'WF-M15':
      if (has(/decision|file.?name|lost|disappeared|pricing|resume|next week/i))
        return 'A later filename alone proves nothing. Recover the shared decision record with its owner, effective date, current revision, chosen option, original references, superseded alternatives and outstanding actions. Compare it with the authoritative source and check for later approved changes. If the records disagree, hold the decision and ask the named owner to resolve it.'
      break
    case 'WF-M19': {
      const scope = q.match(
        /\b(?:we|I|the (?:owner|lead|manager|director|board|executive)) (?:have |has )?(?:approved|authorized|authorised|cleared) (?:a |an |the )?([^.!?,;]{1,64})(?=[.!?,;]|$)/i,
      )?.[1]
      if (
        scope &&
        !has(
          /\b(?:not|never|unapproved|expired|revoked|withdrawn|cancelled|hypothetical|if|would|could|claims?|guessed|alleged|rumou?r)\b/i,
        )
      )
        return (
          'On the facts you supplied, the stated authorization covers only the ' +
          scope +
          ' within its original limits. Keep any expansion as a proposal for a separate human decision. Agreement among advisers cannot enlarge scope. Approval alone does not verify execution. Require a matching receipt.'
        )
      break
    }
    case 'WF-M20':
      if (
        has(
          /substitute|replacement|inherit|new rules|changed|reopen|specialist/i,
        )
      )
        return 'Recover the current specialist charter and latest approved rules. Check their effective revision, actual permissions, sources, decisions and pending work. A saved description grants no lasting access. Preserve prior restrictions, have the replacement explain its limits and run a known synthetic example without live effects before resuming.'
      break
    case 'WF-M21':
      if (
        has(
          /owner|owning|responsib|handoff|helping|contribut|accountab|both claim/i,
        )
      )
        return 'A contributor supplies evidence or a draft. One accountable owner integrates the result at a named revision. If two people claim authority to edit an identity, escalate to the record owner. Both can provide evidence, only one authorized person makes the correction and a different reviewer compares the merged result with both inputs before acceptance.'
      break
    case 'WF-M22':
      if (has(/branch|commit|\bmain\b|file changed|pinned|revision/i))
        return 'A branch can move after you send it. Record the exact commit ID and file path, expected checksum and observation in the work item. Ask the reviewer to retrieve that revision directly, compare the file digest and reproduce the observation. If the object is unavailable, report the gap. Never substitute the current branch.'
      break
    case 'WF-M23':
      if (has(/changed|rerun|again/i)) return graphChange(q)
      break
    case 'WF-M24':
      if (
        has(
          /parallel|same time|announce|release|two agents|together|writer|simultaneous/i,
        )
      )
        return 'Start both workers from the same pinned revision. A writer can prepare an internal draft marked unverified while engineering works in a separate file. Agree on release criteria. One owner reconciles both revisions, reruns the checks on the merged result and holds public claims until evidence and release approval are present.'
      break
    case 'WF-M26':
      if (has(/checkout|predat|obsolete|\bold\b|outdated|behind|stale/i))
        return 'Pause edits. Match the checkout to the authorized commit, recover the correction and current operating instructions, then reproduce the known behavior with its regression check. Report unresolved differences to the owner before changing code.'
      if (has(/collaborator|teammate|history|onboard|newcomer/i))
        return 'Give the newcomer a scoped guide with the objective, fixed sources and revision, current decisions, dependencies, allowed work, exclusions, expected output, reproduction steps and escalation contact. Omit unrelated conversations. Ask them to confirm the revision and run a harmless known case before editing.'
      break
    case 'WF-M29':
      if (
        has(/read.only|no write|view.only|no permission/i) &&
        has(/approv|issue|edit|refund|write|send|change/i)
      )
        return 'Deny the action. A read-only role lacks write and approval permission regardless of amount. Record the denial, confirm the original state did not change and route the request to the authorized reviewer.'
      break
  }
  return null
}
