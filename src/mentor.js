import { guideFor, guideAnswer, guideExample } from './operator.js'
import { everyday } from './everyday.js'
import { foundation } from './foundation.js'
import { reasoning } from './reasoning.js'
import { methodFor, methodAnswer, methodId } from './method.js'
import {
  compilePlan,
  compareAdvice,
  compilePacket,
  reopenPacket,
} from './plan.js'
import { ordersHTML } from './orders.js'
import { prepare } from './output.js'
import { instruction, requestsEffect } from './teaching.js'
import { findArticle, byRoute } from './books.js'
import { reconciliation } from './reconcile.js'
import cases from '../curriculum/cases.json' with { type: 'json' }
import chapters from '../curriculum/chapters.json' with { type: 'json' }
import {
  runtime,
  registry as catalog,
  checksum,
} from '../../workforge-owners/cognitionforge/src/index.js'
import { begin as discourse } from '../../workforge-owners/cognitionforge/src/discourse.js'
import { compose, isDocument } from './documents.js'
import { capacity } from './capacity.js'
import { inspectValues, countDraft } from './inspect.js'
import { interpret, state } from './intelligence.js'
import registry from '../methodology/REGISTRY.json' with { type: 'json' }
import provenance from '../methodology/PROVENANCE.json' with { type: 'json' }
const terms = [
  [/graph engineering|dependency graph|workflow graph/i, 23],
  [/harness/i, 29],
  [/independen|five voices/i, 40],
  [/council/i, 31],
  [/context/i, 3],
  [/macro|pascalcase/i, 4],
  [/audience|prompt/i, 1],
  [/constraint|objective/i, 2],
  [/handoff/i, 23],
  [/missing information/i, 1],
]
const lookup = (id) =>
  registry.entries.find((m) => m.id === id) ||
  (findArticle(id) && {
    id,
    technique_name: findArticle(id).title,
    definition: findArticle(id).plainLanguageSummary,
    documented_origin: [],
  })
const procedures = {
  select: {
    run: ({
      task: { question, previous, lesson, reader, guidance, taskSource },
    }) => {
      if (taskSource) return taskSource
      if (reader) return guidance.id
      const explicit = question.match(/\bWF-M\d+\b/i)?.[0].toUpperCase()
      const hit = terms.find(([pattern]) => pattern.test(question))
      if (/return|go back|original lesson/i.test(question)) return lesson
      if (explicit) return explicit
      if (hit) return 'WF-M' + String(hit[1]).padStart(2, '0')
      return previous || lesson
    },
  },
  evidence: {
    run: ({ deps }) => {
      const m = lookup(deps.select)
      if (!m) return null
      return {
        m,
        sources: m.documented_origin
          .map((id) => provenance.sources.find((s) => s.id === id)?.label)
          .filter(Boolean),
      }
    },
  },
  prepare: {
    run: ({ task, deps }) => {
      const a = findArticle(deps.evidence?.m?.id) || task.pack
      const allowed = !task.app && !requestsEffect(task.question)
      return {
        id: a?.id,
        allowed,
        facts: allowed
          ? inspectValues(task.question, task.prior, a?.id)
          : undefined,
      }
    },
  },
  packet: {
    run: ({ task, deps }) => {
      if (!deps.prepare.allowed) return
      const a = task.pack,
        source = a.id + ' · ' + a.title
      const q = task.question
      if (task.imported) {
        const result = reopenPacket(task.imported, source, task.hash)
        return { ...result, packet: true, reopened: true }
      }
      const previous =
        task.lastPacket &&
        /revise|change|instead|keep|preserve|update|amend|new version|correct|replace|adjust|modify|now|also/i.test(
          q,
        )
          ? task.lastPacket
          : null
      const latest = task.lastDocument
        ? [task.lastDocument.brief, ...task.lastDocument.changes].join('\n')
        : task.briefHistory
      const context =
        /(?:\bthis\b|\bthat\b|\bit\b|above|current|our discussion|conversation|previous|so far)/i.test(
          q,
        )
          ? latest || a.workedExample.fullCopyReadyPrompt
          : ''
      const r = compilePacket({
        goal: q,
        prior: context,
        previous: previous || undefined,
        source,
        revision: task.hash,
      })
      return { ...r, packet: true }
    },
  },
  compile: {
    run: ({ task, deps }) => {
      if (!deps.prepare.allowed) return
      const a = findArticle(deps.prepare.id)
      const brief = task.lastDocument
        ? [task.lastDocument.brief, ...task.lastDocument.changes].join('\n')
        : task.prior
      const prior = /this example/i.test(task.question)
        ? methodFor(a).prompt
        : task.lastPacket?.body || brief || a.workedExample.fullCopyReadyPrompt
      const result = compilePlan({
        goal: task.question,
        prior,
        source: a.id + ' · ' + a.title,
        revision: task.hash,
      })
      return { text: result.text, name: result.filename, body: result.body }
    },
  },
  compare: {
    run: ({ task, deps }) => {
      const text = deps.prepare.allowed && compareAdvice(task.question)
      if (text) return { text, name: 'review.md', body: text }
      return {
        text: 'Paste the two original views on separate lines beginning A: and B:. Use the same cleared evidence for each. I can compare their stated claims here, but cannot confirm who wrote them.',
      }
    },
  },
  drafting: {
    run: ({ task, deps }) =>
      deps.prepare.allowed
        ? compose(task.question, task.lastDocument)
        : undefined,
  },
  counts: {
    run: ({ task, deps }) =>
      deps.prepare.allowed
        ? create(task, findArticle(deps.prepare.id), deps.prepare.facts)
        : undefined,
  },
  work: {
    run: ({ task, deps }) =>
      deps.prepare.allowed
        ? create(task, findArticle(deps.prepare.id), deps.prepare.facts)
        : undefined,
  },

  guide: {
    run: ({ task, deps }) =>
      deps.prepare.allowed && task.guide === deps.prepare.id
        ? guideAnswer(task.question, task.guide, task.prior)
        : undefined,
  },
  teach: {
    run: ({ deps, task }) => {
      const result = deps[task.op]
      if (result) return { ...result, blocked: !deps.prepare.allowed }
      if (
        task.reader &&
        requestsEffect(task.question) &&
        !/[?]/.test(task.question)
      )
        return {
          text: 'This lesson has no authority to take that action. I can prepare a draft for human review. Nothing has been sent, approved or changed.',
          blocked: true,
        }

      const q = task.question,
        e = deps.evidence
      if (!e)
        return {
          text: 'That technique is absent from the registry. Give a current WF-M identifier.',
          blocked: true,
        }
      const { m, sources } = e
      if (requestsEffect(q) && (!task.reader || !/[?]/.test(q)))
        return {
          text: 'This lesson has no authority to take that action. You can prepare a draft and ask a human for review.',
          blocked: true,
        }
      if (
        task.reader &&
        /^(workshop|synthesis)/.test(task.route) &&
        /first|next|prompt|instruction/i.test(q)
      )
        return {
          text:
            task.activeBrief ||
            findArticle(task.lesson).workedExample.fullCopyReadyPrompt,
        }
      // Exact learner quantities take precedence over authored sample outputs.
      if (
        !task.reader &&
        !task.app &&
        /[0-9]/.test(q) &&
        !/exact prompt/i.test(q)
      ) {
        const observed = reconciliation(q, task.prior)
        if (observed) return { text: observed, blocked: true }
      }
      if (task.reader && task.brief) return { text: task.brief }
      if (task.reader)
        return { text: task.guidance.text, blocked: requestsEffect(q) }
      const { app, snapshot } = task
      if (/draft work order/i.test(q))
        return {
          text: `Draft for human review · ${app?.goal || m.technique_name}. Use only ${app ? app.name + ' ' + app.tag + ' fictional records' : m.id + ' and the supplied example'}. ${app ? app.steps.join(' ') : m.proposed_instructional_exercise} Return the evidence, a failed check and a reproducible correction. Stop before sending, publishing or modifying authoritative records.`,
        }
      if (app && /explain|result|signal|status|discrepancy/i.test(q))
        return {
          text:
            snapshot?.app === app
              ? 'Last shared observation · ' +
                snapshot.signal +
                '. This is a status signal only.' +
                ' This does not establish a saved change.'
              : 'Choose Share status in the application to share only its current signal.',
          blocked: true,
        }
      if (app && /practice|checklist|how do i/i.test(q))
        return { text: app.steps.join(' ') }
      if (app && /source/i.test(q))
        return {
          text:
            app.name +
            ' ' +
            app.tag +
            ' · ' +
            app.goal +
            '. See the pinned source in Guided practice. Methodology · ' +
            sources.join(' '),
        }
      if (/sources?|provenance|evidence for/i.test(q))
        return {
          text:
            'Sources for ' +
            m.id +
            ' · ' +
            (sources.join(' · ') ||
              'WorkForge authored synthetic chapter · ' + m.technique_name),
          blocked: true,
        }
      if (
        /net (change|vs|or)|gross (change|disput)|fixture check|complete.?[: ]+false/i.test(
          q,
        )
      )
        return {
          text: 'In the reconciliation workshop, net adds signed differences. Gross adds their absolute values. Opposite discrepancies can cancel in net while both need review. The reference shows both calculations with synthetic rows. I cannot inspect or approve your local file.',
          blocked: true,
        }
      if (findArticle(m.id) && !m.intended_learning_outcome)
        return {
          text: 'I cannot verify that question here. Open Observe for the complete chapter example.',
        }
      const comparison = reconciliation(q, task.prior)
      if (comparison) return { text: comparison, blocked: true }
      if (/independen|five voices/i.test(q))
        return {
          text: 'Simulating several voices in one model gives you zero independent reviews. Separate reviewers must inspect the evidence separately and disclose shared assumptions.',
          blocked: true,
        }
      if (
        /graph engineering|dependency graph|workflow graph|harness/i.test(q)
      ) {
        const ch = chapters[/harness/i.test(q) ? 2 : 3]
        return { text: ch.intro + ' ' + ch.worked }
      }
      if (/changed case|change one assumption/i.test(q))
        return { text: cases[m.id].twist + ' ' + cases[m.id].solution }
      if (/worked case/i.test(q))
        return {
          text:
            'Synthetic example · ' +
            cases[m.id].scene +
            ' ' +
            cases[m.id].answer +
            ' ' +
            cases[m.id].reason,
        }
      if (/example|illustrat/i.test(q))
        return { text: 'Synthetic example · ' + m.representative_example.text }
      if (/audience/i.test(q))
        return {
          text: 'Knowing who will read the result helps you choose useful details. A receiving supervisor needs the quantity gap and a review request. A customer may need a plain-language status update.',
        }
      if (/council/i.test(q))
        return {
          text: 'Assign each role a different question, such as cost, feasibility or risk. Collect their findings before comparing them. Simulated viewpoints can expose disagreement but cannot establish independent review.',
        }
      if (/missing information/i.test(q))
        return {
          text: 'Ask for the missing fact. Leave the decision open until it is verified.',
        }
      if (
        /calendar|weather|stock price|sports score|password/i.test(q) ||
        (!/explain|what does (this|that)|why|return|go back|WF-M|clarify|simpler/i.test(
          q,
        ) &&
          !terms.some(([r]) => r.test(q)))
      )
        return {
          text: 'I cannot verify that from this lesson. Ask for an example, a source or a technique by ID.',
          blocked: true,
        }
      return { text: m.definition + ' ' + m.intended_learning_outcome }
    },
  },
}

function create(task, source, facts) {
  const { question: q, app, pack, prior, lastDocument, meaning } = task
  if (!pack || app || requestsEffect(q)) return null
  const a = source || pack
  const topic = a
  const help = everyday(q, pack, prior)
  if (
    help &&
    task.op === 'work' &&
    !/\b(?:exact prompt|another example)\b/i.test(q)
  )
    return help
  if (task.directAnswer && !facts?.values) return { text: task.directAnswer }
  if (task.op === 'counts' && facts?.kind === 'counts') {
    const text = facts.text + '\n\n' + countDraft(q, facts.values)
    return { text, body: text, name: 'note.txt', counts: facts.values }
  }
  if (
    facts?.kind === 'variance' &&
    facts.values &&
    !/(?:send|approve|post|pay)\b/i.test(q) &&
    !/\b(?:price history|deadline|delivery|other question)\b/i.test(q)
  ) {
    const line =
      facts.text +
      '\nCalculate billed minus ordered, then multiply by the unit price. A negative result means fewer billed units than ordered. It does not establish a refund.'
    return { text: line, body: line, name: 'comparison.txt' }
  }
  if (task.method && !facts) {
    const text = methodAnswer(q, pack)
    if (text) return { text }
  }
  if (
    task.lastDocument &&
    /^(?:please )?(?:give me |show me )?(?:the |that )?(?:exact|full|original) (?:prompt|instruction|brief)\b/i.test(
      q,
    ) &&
    task.prior
  )
    return {
      text: [task.lastDocument.brief, ...task.lastDocument.changes].join('\n'),
    }
  const show =
    /^(?:please )?(?:show me how|demonstrate|do (?:this|that)|show me (?:that|this)|walk me through|give me a demonstration)(?: to do)?(?: (?:this|that|it|the example))?(?: right now)?[.!?]*$/i.test(
      q,
    )
  if (
    show &&
    task.counts &&
    /chairs|seats|capacity|planned|count|shortfall/i.test(prior)
  )
    return { ...capacity(task.counts), counts: task.counts }
  const orders = findArticle('B04-01')
  const revised = q === orders.tryWithGuidance.walkthrough
  if (q === orders.workedExample.fullCopyReadyPrompt || revised)
    return {
      text:
        (revised
          ? orders.tryWithGuidance.expectedResult
          : orders.workedExample.expectedOutput) +
        '\n' +
        orders.practice.reason +
        '\nSave the file and open it in a browser. Each quantity is editable.',
      name: revised ? 'dashboard-revised.html' : 'dashboard.html',
      body: ordersHTML(revised),
    }
  if (
    a.id === 'B04-01' &&
    (show ||
      /^(?:make|create|build|give me|download|generate) (?:an? |the )?(?:operational |order |orders |example )?dashboard[.!]?$/i.test(
        q,
      ))
  ) {
    const w = a.workedExample
    return {
      text: [
        a.title,
        'Copy this into your coding assistant',
        w.fullCopyReadyPrompt,
        'Expected result',
        w.expectedOutput,
        a.practice.reason,
        'Download dashboard.html and open it in a browser. Change the billed count on A to 10. All three orders now match. Restore the original to see the exception again.',
      ].join('\n\n'),
      name: 'dashboard.html',
      body: ordersHTML(),
    }
  }

  if (/^(?:why|why is that|why does that work)[?.!]*$/i.test(q))
    return { text: a.practice.reason + '\n' + a.coach.explanation }
  if (show) {
    const w = a.workedExample,
      g = a.tryWithGuidance
    const text = [
      a.title,
      a.practice.reason,
      '1. Copy this instruction into an approved assistant.\n' +
        w.fullCopyReadyPrompt,
      '2. Authored result\n' + w.expectedOutput,
      '3. Send this revision\n' + g.walkthrough,
      'Revised result\n' + g.expectedResult,
      'If the reply is wrong\n' + a.practice.repair,
    ].join('\n\n')
    return { text, body: text, name: a.id + '.md' }
  }
  const change = q.match(
    /(?:^|\b)(?:(?:change|set|update|make|revise|adjust|correct)\s+)?(it|that|the confirmed count|confirmed|received|planned|observed)\s*(?:to|is now|is|=|:)\s*(\d+)[.!]?$/i,
  )
  if (
    change &&
    (!facts?.values || /change|revise|adjust|return|back|instead/i.test(q))
  ) {
    const before = task.counts
    if (!before || before.planned == null || before.observed == null)
      return {
        text: 'Which value should change? Name the planned and confirmed counts, or give the record ID and replacement value.',
      }
    if (+change[2] > 100000000)
      return {
        text: 'Keep counts between zero and 100,000,000. The earlier file is unchanged.',
      }
    const counts = {
      ...before,
      [/planned/i.test(change[1]) ? 'planned' : 'observed']: +change[2],
    }
    return { ...capacity(counts), counts }
  }
  if (
    task.counts &&
    /^(?:(?:please )?(?:go )?(?:return|back) to (?:the )?(?:seats|chairs|capacity|shortfall|original counts)|(?:draft|write) (?:that|the) note)[.?!]?$/i.test(
      q,
    )
  )
    return { ...capacity(task.counts), counts: task.counts }
  if (
    /^(?:what|which|where|how|why|can|could|does|explain|teach|tell|describe|define|help)\b/i.test(
      q,
    ) &&
    /(?:machine|ai|agent)[ -]to[ -](?:machine|ai|agent)|machine.readable prompt/i.test(
      q,
    )
  )
    return {
      text: 'A structured prompt passes a decision from one assistant to another. The hierarchy keeps the role, current sources, requirements, exclusions and recovery instructions together. The receiver should restate the scope, flag missing inputs and wait before any external action. YAML expresses the request and confers no permission.\n\nFor example, ask “Compile an AI-to-AI prompt packet for a draft-only check of 32 reserved seats against 28 confirmed by schedule r4. Do not notify anyone.” The receiver should report 4 open seats, name schedule r4, and leave notifications on hold. See WF-M12 for both complete versions.',
    }
  const output = prepare({ ...task, article: topic })
  if (output)
    return {
      ...output,
      counts: facts?.kind === 'counts' ? facts.values : undefined,
    }
  const meta = /meta[ -]?prompt/i.test(q)
  if (
    (meta &&
      /\b(?:produce|give|write|create|generate|craft|build|draft|prepare|make|show)\b/i.test(
        q,
      )) ||
    /\b(?:assemble|prepare|create|give me|write|build|draft)\b.*(?:red team|council|review packet|macro|harness)/i.test(
      q,
    )
  ) {
    const actual = /\b(this|that|it|last|current)\b/i.test(q)
    const objective = actual
      ? [q, task.prior || a.workedExample.fullCopyReadyPrompt].join('\n')
      : q
    let text
    if (meta)
      text =
        'Act as an instruction editor. First extract the objective, intended reader, source version, unknowns, deliverable and stop condition from my brief. Preserve every prohibition verbatim. If a required source is missing, ask only for that source. Otherwise return one copy-ready prompt, explain each constraint and give a second prompt for revising a wrong claim. Do not execute either prompt.\nBrief · ' +
        objective
    else if (/macro/i.test(q))
      text =
        '@@CheckDraft;ReviewSource;DraftOnly;HoldForApproval;\nExpansion · ' +
        objective +
        '\nQuote the controlling source. Prepare a draft only. Stop for human approval. This shorthand requires its expansion and grants no permissions.'
    else if (/harness/i.test(q))
      text =
        'Input · ' +
        objective +
        '\nBoundary · Local read and draft only. Reject missing sources.\nDependencies · {"Read":[],"Draft":["Read"],"Compare":["Read","Draft"],"Hold":["Compare"]}\nCheck · Compare the draft against the supplied brief. Every amount and prohibition must agree with the source. An absent input returns a hold.\nStop and retain both versions on mismatch. No external execution.'
    else
      text =
        'Independent review packet · Send separately to each reviewer. Do not share peer replies before initial judgments.\nObjective · ' +
        objective +
        '\nRole A · Operations. Identify affected users and reversibility.\nRole B · Evidence. Quote the source for each claim and isolate unknowns.\nRole C · Red team. Find a counterexample, unsupported assumption and observable failure.\nReturn a recommendation, supporting facts, objections and what evidence would change it.\nSynthesis · Preserve dissent verbatim. Resolve conflicts using the controlling record. Hold unsupported claims. Return a proposed order with owner, scope, output and acceptance evidence. No actions authorized.'
    return { text, body: text, name: 'instructions.md' }
  }
}
const dependencies = {
  select: [],
  evidence: ['select'],
  prepare: ['evidence'],
  compile: ['prepare'],
  packet: ['prepare'],
  compare: ['prepare'],
  drafting: ['prepare'],
  work: ['prepare'],
  counts: ['prepare'],
  guide: ['prepare'],
  teach: ['evidence', 'prepare'],
}
function routeOperation(q, ctx) {
  if (ctx.app || requestsEffect(q)) return 'work'
  const request =
    /^(?:(?:ok(?:ay)?|hey|please|could you|can you|would you|i (?:want|need|would like)(?: you to)?)\b[\s,]*)*(?:commission|make|give|draft|write|build|create|design|issue|assemble|develop|convert|turn|prepare|compile|package|export|produce|generate|change|revise|translate|rewrite|format|put together|share|send|a |an |the )\b/i.test(
      q,
    )
  const packet =
    /\b(?:yaml|(?:machine|ai|agent)[ -]to[ -](?:machine|ai|agent)|(?:structured |nested |hierarchical )?prompt packet|(?:multi[ -]?agent|structured|machine.readable|agent) hand[ -]?off)\b/i
  const workOrder =
    /\b(?:work[ -]?order|operational plan|action plan|implementation plan|execution plan|handoff|hand-off|context packet|agent brief)\b/i
  const edit =
    ctx.lastPacket &&
    /^(?:please )?(?:revise|change|instead|keep|preserve|update|amend|correct|replace|adjust|modify|now|also|make it)\b/i.test(
      q,
    ) &&
    !/\b(?:dashboard|message|report|work order|email|letter|memo|proposal|explain)\b/i.test(
      q,
    )
  const negate =
    /\b(?:do not|don't|don’t|without|no|skip|avoid)\s+(?:(?:make|create|use|write|draft|produce|any|a|an|the|using)\s+)*(?:yaml|packets?|work order|handoff|templates?)\b/i.test(
      q,
    )
  if (
    !ctx.imported &&
    /\b(?:explain|what is|what are|why|what does|how (?:do|does|would|can|should))\b/i.test(
      q.slice(0, 25),
    ) &&
    !/^(?:compile|write|draft|make|build)/i.test(q)
  )
    return 'work'
  if (
    ctx.imported ||
    (!negate &&
      ((request && packet.test(q) && !/\bwork[ -]?order\b/i.test(q)) || edit))
  )
    return 'packet'
  if (
    /(?:compare|synthesi[sz]e|combine|contrast|reconcile)\b[\s\S]*(?:reviews?|advice|opinions?|responses?|assessments?|\bA\s*:)/i.test(
      q,
    ) ||
    /\n\s*B:/i.test(q)
  )
    return 'compare'
  if (request && !negate && workOrder.test(q)) return 'compile'
  if (
    /\b(?:note|letter|message|email|memo)\b/i.test(q) &&
    inspectValues(q, ctx.prior)?.kind === 'counts'
  )
    return 'counts'
  return isDocument(q, ctx.lastDocument) ? 'drafting' : 'work'
}
const operations = catalog(
  Object.entries(procedures).map(([key, v]) => ({
    id: 'wf_' + key,
    key,
    needs: dependencies[key],
    description: 'WorkForge ' + key,
    example: 'Show me how to do that right now',
    run: v.run,
  })),
  [],
)
const domain = {
  id: 'workforge',
  revision: '009.7',
  capabilities: operations.manifest,
  operations: operations.operations,
  prepare(question, ctx) {
    const { lesson, route, previous, prior, app } = ctx
    const meaning = discourse(question, {}, ctx).meaning
    const context =
      route === 'chat' &&
      previous &&
      !meaning.resume &&
      !/return|go back|original lesson/i.test(question)
        ? previous
        : lesson
    const guidance =
      !app &&
      (byRoute(route) ||
        route === 'chat' ||
        /^B[0-9]/.test(lesson) ||
        /^workshop|^synthesis/.test(route)) &&
      instruction(question, findArticle(context), prior, route === 'chat')
    const intent = routeOperation(question, ctx)
    const guide =
      !app &&
      guidance &&
      (intent === 'work' || (!ctx.imported && guideExample(question))) &&
      !requestsEffect(question) &&
      guideFor(question, context, prior)
    const op = guide ? 'guide' : intent
    const direct =
      /^(?:show me how(?: to do (?:this|that))?(?: right now)?[.!?]*$|why\??$|give me the exact|demonstrate|return to|go back)/i.test(
        question,
      )
    const exact =
      guidance &&
      / · (?:concept|reference|decision|definition|authority|steps|inspector[^\]]*)\]/.test(
        guidance.text,
      )
    const related = ctx.pack && methodId(question, ctx.pack)
    const extraExample =
      /(?:another|different|new|transfer) (?:example|case)/i.test(question)
    const bare =
      !/^(?:why|which|how|when|where)\b/i.test(question) &&
      /^(?:(?:please )?(?:define|explain|tell me about|what is|what are) (?:the |an? )?)?[^?]{1,68}[?.!]?$/i.test(
        question,
      ) &&
      / · reference\]/.test(guidance?.text || '')
    const guarded =
      /\b(?:weather|live price|winning numbers|current time|personal calendar|password)\b/i.test(
        question,
      )
    const clauses = question.split(/\?\s+[A-Z]/i).length > 1
    const scoped =
      guidance?.anchor?.endsWith(' · steps') !== true &&
      op === 'work' &&
      ctx.pack &&
      guidance &&
      !guarded &&
      !direct &&
      !requestsEffect(question) &&
      !extraExample &&
      !bare &&
      !clauses &&
      !/\b(?:exact prompt|verbatim|change one assumption|change the input|what should i see|worked example|copy prompt|where should i begin|corrigendum)\b/i.test(
        question,
      )
    const directAnswer =
      scoped &&
      route !== 'chat' &&
      (foundation(question, ctx.pack) || reasoning(question, ctx.pack, prior))
    const method =
      !guidance?.anchor?.endsWith(' · steps') &&
      guidance &&
      !directAnswer &&
      (!exact ||
        extraExample ||
        (related &&
          related !== guidance.id &&
          !/ · (?:reference|authority|inspector|concept)/i.test(
            guidance.text,
          ))) &&
      !guarded &&
      op === 'work' &&
      !app &&
      !direct &&
      !requestsEffect(question) &&
      related
    const taskSource = app
      ? null
      : directAnswer
        ? lesson
        : [
              findArticle('B04-01').workedExample.fullCopyReadyPrompt,
              findArticle('B04-01').tryWithGuidance.walkthrough,
            ].includes(question)
          ? 'B04-01'
          : op !== 'work' || (direct && route !== 'chat')
            ? lesson
            : method || null
    return {
      ...ctx,
      question,
      meaning,
      op,
      method,
      guide,
      taskSource: guide || taskSource,
      directAnswer,
      guidance,
      reader: !!guidance,
      objectives: [op, 'teach'],
    }
  },
  choices() {
    return { menu: {}, summary: 'Deterministic selection only' }
  },
  admit() {
    return null
  },
  plan(task, stage) {
    return stage === 'plan'
      ? operations
          .expand(task.objectives)
          .map((node) =>
            node.id === 'teach'
              ? { ...node, needs: [...node.needs, task.op] }
              : node,
          )
      : []
  },
  validate(task, r) {
    return (
      typeof r.teach?.text === 'string' &&
      !!r.evidence?.m &&
      r.select === r.evidence.m.id &&
      (!r[task.op]?.name ||
        (r.prepare.allowed &&
          typeof r[task.op].body === 'string' &&
          r[task.op].body.length > 0))
    )
  },
  finish(task, r) {
    return {
      text: r.teach.text,
      sources: [r.select],
      gaps: /cannot verify|unknown/i.test(r.teach.text)
        ? ['Evidence incomplete']
        : [],
      constraints: ['No external effects'],
      context: { lesson: task.lesson, hash: task.hash },
    }
  },
}
const coordinator = runtime(domain)
export const packHash = (a) =>
  checksum([
    a.id,
    a.book,
    a.chapterId,
    a.guide,
    a.practice,
    a.workedExample,
    a.tryWithGuidance,
    a.topics,
    a.sourceRefs,
    a.coach,
    methodFor(a),
    domain.revision,
    domain.capabilities,
  ])
export async function answer(
  question,
  lesson,
  history,
  generate = false,
  app = null,
  snapshot = null,
  route = '',
  brief = '',
  imported = null,
) {
  const pack = findArticle(lesson)
  const hash = pack ? await packHash(pack) : null
  const remembered = history.filter(
    (t) => t.trace?.hash === hash && t.trace?.pack === lesson,
  )
  const priorTurn = remembered.at(-1)
  const lastCounts = remembered.findLast((t) => t.output?.counts || t.counts)
  const lastDraft = remembered.findLast((t) => t.output?.doc)
  const continuing =
    priorTurn?.output?.doc ||
    /\b(?:report|message|memo|earlier draft|original proposal|SOP|[A-Z]\d+ corrected)\b/i.test(
      question,
    )

  const lastPacket = priorTurn?.output?.packet
    ? priorTurn.output
    : /(?:previous|last|earlier) (?:YAML|packet|handoff)/i.test(question)
      ? remembered.findLast((t) => t.output?.packet)?.output
      : null
  // Carry only the current conversational objective. Never attach unrelated
  // earlier topics or an imported packet just because the thread is long.
  const chain = []
  for (const turn of remembered.slice(-5).reverse()) {
    if (requestsEffect(turn.question) || turn.output?.reopened) break
    if (turn.output?.name === 'browser-prompt.txt') {
      chain.unshift(turn.output.body)
      break
    }
    chain.unshift(turn.question)
    if (
      !/^(?:also|keep|revise|change|and |add |more |make it|now |instead|actually|use |remove )/i.test(
        turn.question,
      )
    )
      break
  }
  const briefHistory = chain.join('\n').slice(0, 15000)
  const context = {
    lesson,
    pack,
    hash,
    imported,
    lastPacket,
    briefHistory,
    app,
    snapshot,
    brief,
    route,
    prior: priorTurn?.question || '',
    previous: priorTurn?.id,
    monthly: priorTurn?.output?.rows,
    counts: lastCounts?.output?.counts || lastCounts?.counts,
    lastDocument: continuing ? lastDraft?.output?.doc : undefined,
    activeBrief:
      typeof document === 'undefined'
        ? ''
        : document.querySelector(
            '#course .ai-brief pre, .syn-main .ai-brief pre',
          )?.textContent,
  }
  const raw = await coordinator.run(question, {
    previous: { domain: domain.id, revision: domain.revision, context },
  })
  const results = raw.results
  const trace = {
    ...raw.trace,
    ...raw.trace.graphs[0],
    invocations: raw.trace.invocations,
    pack: lesson,
    book: pack?.book,
    chapter: pack?.chapterId,
    hash,
    revision: domain.revision,
    sources: raw.evidence,
    unknowns: raw.unresolved,
  }
  const note = results.evidence?.m
  const result = {
    question,
    id: note?.id || lesson,
    text: raw.text,
    ...(results[raw.objectives[0]]?.name
      ? { output: results[raw.objectives[0]] }
      : {}),
    ...(results.prepare.facts?.kind === 'counts' && results.prepare.facts.values
      ? { counts: results.prepare.facts.values }
      : {}),
    trace,
  }
  if (
    generate &&
    state.phase === 'Ready' &&
    note &&
    !results.teach.blocked &&
    !app &&
    !requestsEffect(question)
  ) {
    const extra = await interpret(
      question,
      note.id +
        ' · ' +
        note.technique_name +
        ' · ' +
        raw.objectives[0] +
        ' · ' +
        result.text,
      remembered
        .slice(-2)
        .map((t) => ({ user: t.question, assistant: t.text })),
    )
    if (extra.answer) result.generated = extra.answer
    else
      result.modelNotice =
        'The model returned no supported explanation. The source answer remains available.'
    result.modelTrace = extra.trace
    result.trace = {
      ...trace,
      local: extra.trace,
      acceptedInterpretation: !!extra.answer,
    }
  }
  return result
}
