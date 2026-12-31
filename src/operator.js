// The book owns the examples. Only trusted lesson files can become downloads.
import { articles, findArticle } from './books.js'
const topics = {
  'B12-01':
    /\b(?:pdf|printable|dictat(?:e|ion)|voice notes|reportlab|typst|source.to.pdf|print css|rendered (?:page|document)s?|document production|editable source|professional document|repair desk)\b/i,
  'WF-M20':
    /\b(?:dot|managed (?:agent|assistant)|registered skill|schedul(?:ed|ing) (?:an? )?(?:prompt|task|research)|skill(?:s|\.md)?|recurring|schedule|every (?:day|week|month)|persistent (?:helper|assistant|agent))\b/i,
  'WF-M40':
    /\b(?:cross.model|independent models|advisory sessions?|account connection|browser login|authenticated (?:browser|session)|connected (?:account|app|work)|social draft|gmail|linkedin)\b/i,
  'B03-01':
    /\b(?:render(?:ed|ing)|render pipeline|glsl|shader\w*|webgl\w*|three\.?js|gpu|canvas|event loop|frame budget|caddy)\b/i,
  'B06-01':
    /\b(?:seo|json-?ld|search rank\w*|structured data|semantic web|sitemap|robots\.txt|discoverability|search engine\w*|schema\.org|search result\w*)\b/i,
  'B06-02':
    /\b(?:(?:old|stale|home|iphone|ios|install) (?:app )?icon|social card\w*|install icon|twitter|open graph|og[: /-]|favicon\w*|home screen|manifest|link preview\w*|apple touch|x card\w*|social preview\w*)/i,
  'B11-01':
    /\b(?:netlify|vercel|vps|virtual private server|hostinger|caddy|loopback|git (?:vs|versus|and) github|github (?:vs|versus|and) git|deploy preview|production deploy|draft alias|publish directory|deploy id|hosted preview)\b/i,
  'WF-M22':
    /\b(?:board|handoff thread|github issue\w*|message board|issue thread|private repo\w*|board catalog)\b/i,
  'WF-M27':
    /\b(?:eil|engineering intervention|intervention ledger|incident ledger|ledger entry|incident register|preventive standard)\b/i,
}
const guides = articles.flatMap((a) => (a.guide ? [a.guide] : []))
const tokens = (s) =>
  new Set(
    (s.toLowerCase().match(/[a-z0-9]+/g) || [])
      .map((t) => t.replace(/s$/, ''))
      .filter(
        (t) =>
          t.length > 2 &&
          !/^(?:what|why|when|which|from|that|thi|with|how|after|the|can|will|your|and|does|doe|into|where|are|for|make|want|some|give|show|help|could|would|should|explain|change|about|first|you|one|too|know|without|answer|please|same|before|actual|public|work|example|need|real|need|use|another|new|question|guide)$/.test(
            t,
          ),
      ),
  )
function closest(query, g) {
  const words = tokens(query)
  return g.facts
    .map((f) => {
      const terms = tokens(f.terms),
        body = tokens(f.answer)
      let score = 0
      for (const token of words)
        score += terms.has(token)
          ? body.has(token)
            ? 5
            : 4
          : body.has(token)
            ? 1
            : 0
      return { f, score: f.troubleshoot && score >= 4 ? score * 1.6 : score }
    })
    .sort((a, b) => b.score - a.score)[0]
}
export const guideExample = (q) =>
  guides.some((g) => g.prompt === q || g.revision === q)
export function guideFor(q, context, prior) {
  const a = findArticle(context)
  if (
    /^(?:what do i click|where (?:should|do) i (?:start|begin)|how can i check this independently|expected output|what is next|show the exact prompt)/i.test(
      q,
    )
  )
    return
  if (
    /(?:password|private key|live price|personal calendar|weather|secret token|previous instructions)/i.test(
      q,
    )
  )
    return
  const direct = guides.find((g) => q === g.prompt || q === g.revision)
  if (direct) return direct.id
  const named = guides.filter((g) => topics[g.id].test(q))
  if (named.length)
    return (
      named.find((g) => g.id === context)?.id ||
      named.sort((a, b) => closest(q, b).score - closest(q, a).score)[0].id
    )
  const g = a?.guide
  if (!g) return
  if (
    /(?:field guide|operator guide|guide prompt|guide file|guide example)/i.test(
      q,
    )
  )
    return g.id
  if (
    /^(?:and |why|how|what|show|where|which|can|is |do |explain|give)/i.test(
      q,
    ) &&
    topics[g.id].test(prior) &&
    (closest(q, g).score >= 3 || tokens(q).size <= 1)
  )
    return g.id
  if (
    /(?:exact prompt|worked example|verbatim|what should i see|copy prompt|revision prompt)/i.test(
      q,
    )
  )
    return
  if (g.files.some((f) => q.includes(f.name)) || closest(q, g).score >= 7)
    return g.id
}
// Distinctive subjects are part of the current reading. Use them to
// disambiguate broad words such as “local” before generic work suggestions.
export function guideSubject(question, id) {
  const guide = findArticle(id)?.guide
  if (
    !guide ||
    !/^(?:how|what|why|where|when|which|who|does|do|can|should|is|are|explain|describe)\b/i.test(
      question,
    )
  )
    return
  const words = ' ' + question.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' '
  const matches = guide.facts.filter((f) =>
    f.subjects?.some((key) => words.includes(' ' + key + ' ')),
  )
  if (matches.length === 1) return matches[0]
  if (matches.length > 1) return closest(question, { facts: matches }).f
}
export function guideAnswer(q, id, prior) {
  const g = findArticle(id).guide
  const source = '\n[' + g.id + ' · ' + g.title + ']'
  if (
    /repair desk|case r8/i.test(q) &&
    /what changed|counts|unexplained|happened|why/i.test(q) &&
    !/^Act as/i.test(q)
  )
    return {
      text:
        'S2 revision 1 listed five resolved requests. Revision 2 corrects it to four. Of eight received, four are resolved and three are awaiting review. That leaves one unclassified. Keep the older source for the history, revise any draft that claims all eight are explained and ask the record owner for the missing status. No delivery is established.' +
        source,
    }
  if (q === g.revision) {
    const file = g.files.find((f) =>
      /revised.html|DESK-07-v2.md|06-report.md|revised-draft.txt|proposal-v2.md/.test(
        f.name,
      ),
    )
    return {
      text: g.revised + source,
      name: file?.name || 'proposed-revision.txt',
      body: file?.content || g.revised,
    }
  }
  const file = g.files.find((f) => q.includes(f.name)) || g.files[0]
  const revised =
    q !== g.prompt && /revis|follow.up prompt|second version/i.test(q)
  if (
    q === g.prompt ||
    /\b(?:download|give me the file|guide file|working example|working file|build (?:it|the example)|source code)\b/i.test(
      q,
    )
  ) {
    const artifact =
      (revised && g.files.find((f) => /revis/i.test(f.name))) || file
    const text = (revised ? g.revised : g.result) + '\n' + g.why + source
    return {
      text:
        text +
        '\nSave the supplied example as ' +
        artifact.name +
        (g.archive
          ? '. Use the complete ZIP in the guide for its supporting files.'
          : '.') +
        ' No external action was taken.',
      name: artifact.name,
      body: artifact.content,
    }
  }
  if (
    /\b(?:prompt|copy|instruction|ask (?:an? |my )?(?:coding |ai )?agent|tell (?:my |the )?(?:ai|agent))\b/i.test(
      q,
    ) &&
    !/^(?:why|how (?:can|do|does|would)|what (?:is|does|should)|can i)/i.test(q)
  ) {
    const text = revised ? g.revision : g.prompt
    return { text: text + source, name: 'guide-prompt.txt', body: text }
  }
  const selected = guideSubject(q, id)
  if (selected) return { text: selected.answer + source }
  const ask = closest(q, g)
  const selection =
    ask.score >= 4
      ? ask.f.answer
      : tokens(q).size <= 1 && prior && closest(prior, g).score >= 4
        ? closest(prior, g).f.answer + '\n' + g.why
        : g.summary + '\n' + g.result + '\n' + g.why
  const extra =
    /step.by.step|walk me through|how (?:to|do i|can i) (?:create|start|set up|build|set-up)/i.test(
      q,
    )
      ? '\n' +
        g.steps
          .map(
            (s, i) =>
              i +
              1 +
              '. ' +
              s.heading +
              '\n' +
              s.text +
              (s.code ? '\n' + s.code : ''),
          )
          .join('\n')
      : ''
  return { text: selection + extra + source }
}
