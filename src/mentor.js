import { guideTurn } from './semantic-guide.js'
import { inScope, journal } from './draft-scope.js'
import { recordOptionChange } from './option-revision.js'
import { interpretTurn } from './dialogue-act.js'
import {
  optionRequest,
  retainedOptions,
  resolveTurn,
  relevantNote,
} from './turn-policy.js'
import {
  reviseInstruction,
  startsNewInstruction,
  transferIntent,
} from './instruction-state.js'
import { comparisonFollowup } from './request-frame.js'
import { validateGuide, portableRequest } from './request-review.js'
import { playgroundAnswer } from './playground.js'
import { resolveRequest, bindRequest } from './active-request.js'
import { projectProcedure } from './project-procedure.js'
import { comparisonOptions } from './comparison.js'
import { learningRequest } from './learning-request.js'
import { passageQuestion, passageReply } from './passage.js'
import { moduleGuide, isInstruction, moduleContext } from './module-guide.js'
import { relatedTurn, privateInput, unsupportedGuide } from './model-scope.js'
import releases from '../brand/releases.json' with { type: 'json' }
import { requestedFile } from './workspace-actions.js'
import { sessionArtifact, sameWorkspace } from './working-session.js'
import { splitObjective, projectContext } from './project.js'
import {
  browserConstruction,
  conversation,
  example as publishedExample,
} from './conversation.js'
import {
  guideFor,
  guideAnswer,
  guideExample,
  guideSubject,
} from './operator.js'
import { openTurn, closeTurn, visibleReply } from './reply-authority.js'
import { answerPacks, packExplanation } from './answer-packs.js'
import {
  everyday,
  socialReply,
  stripCourtesy,
  coordinatorWelcome,
} from './everyday.js'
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
import { findArticle, byRoute, workGuide } from './books.js'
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
// Surface retrieval uses the very same structured passages as the reader.
// A question about a personal situation stays in the operator's conversation.
function workspacePassage(question) {
  const words = new Set(question.toLowerCase().match(/[a-z]+/g) || [])
  if (
    !/^(what|how|why|where|explain|describe|who|when|help me understand|can you explain)\b/i.test(
      question,
    )
  )
    return
  const matches = workGuide.sections
    .map((section) => {
      const score = section.topics
        .split(' ')
        .reduce((n, x) => n + Number(words.has(x) || words.has(x + 's')), 0)
      return { section, score }
    })
    .sort((a, b) => b.score - a.score)
  const hit = matches[0]
  if (hit.score)
    return [
      hit.section.heading,
      ...hit.section.content
        .filter((x) => ['p', 'blockquote'].includes(x.kind))
        .map((x) => x.text),
    ].join('\n\n')
  if (
    [
      'page',
      'learning',
      'teaching',
      'guide',
      'lesson',
      'purpose',
      'here',
      'learn',
      'accomplish',
    ].some((w) => words.has(w))
  )
    return [
      workGuide.title,
      workGuide.lead,
      ...workGuide.sections.map((x) => x.heading + ' · ' + x.content[0].text),
    ].join('\n\n')
}
const procedures = {
  scope: {
    run: ({ task }) =>
      task.resolution || { mode: 'Coordinator', text: task.boundary },
  },
  library: {
    run: ({ deps, task }) => {
      if (!deps.prepare.allowed) return
      if (task.instruction && task.instruction.id === deps.prepare.id)
        return {
          text: task.instruction.text,
          instruction: task.instruction,
          mode: 'Executive Coordinator',
        }
      if (task.reading && deps.prepare.id === task.lesson)
        return passageReply(task.lesson, task.reading, task.readingFollowup)
      if (deps.prepare.id === task.turn.pack)
        return packExplanation(task.turn.pack, task.question)
    },
  },
  workspace: {
    run: ({ task, deps }) =>
      deps.prepare.allowed && task.passage
        ? { mode: 'Workspace guide', text: task.passage }
        : undefined,
  },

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
        facts:
          allowed && !task.instruction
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
      const latest =
        projectContext(task.project) ||
        (task.lastDocument
          ? [task.lastDocument.brief, ...task.lastDocument.changes].join('\n')
          : task.briefHistory)
      const context =
        /(?:\bthis\b|\bthat\b|\bit\b|above|current|our discussion|conversation|previous|so far)/i.test(
          q,
        )
          ? latest ||
            (/this example/i.test(q) ? a.workedExample.fullCopyReadyPrompt : '')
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
      const brief =
        projectContext(task.project) ||
        (task.lastDocument
          ? [task.lastDocument.brief, ...task.lastDocument.changes].join('\n')
          : task.prior)
      const prior = /(?:this|lesson|the) example/i.test(task.question)
        ? methodFor(a).prompt
        : task.lastPacket?.body || brief || ''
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

  handoff: {
    run: ({ task, deps }) => {
      if (
        !deps.prepare.allowed ||
        !task.fileRequest ||
        deps.prepare.id !== task.taskSource
      )
        return
      const [kind, title, why] = task.fileRequest
      const file = sessionArtifact(task.workingTurns, kind)
      if (!file)
        return {
          mode: 'Coordinator',
          text: 'I need a current idea or draft to work from. Describe what you are trying to do in your own words. I will keep that context in this conversation.',
        }
      return {
        name: file.name,
        body: file.body,
        sessionKind: kind,
        mode: 'Coordinator · draft',
        text: title + '\n' + why + ' Nothing has been sent.\n\n' + file.body,
      }
    },
  },
  conversation: {
    run: ({ task, deps }) =>
      deps.prepare.allowed && deps.prepare.id === task.taskSource
        ? conversation(task.question, task.pack, task.previousTurn, task)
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
          text: 'WorkForge has no authority to take that action. I can prepare a draft for human review. Nothing has been sent, approved or changed.',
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
          text: 'WorkForge has no authority to take that action. You can prepare a draft and ask a human for review.',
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
      const observation = app && playgroundAnswer(app, snapshot, q)
      if (observation) return { text: observation, blocked: true }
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
  if (
    a.id === 'B04-01' &&
    /dashboard/i.test(q) &&
    /agent|assistant|ask|build|instruct|describe|request|commission|prompt/i.test(
      q,
    ) &&
    !/[0-9]/.test(q) &&
    !/verbatim|exact|copy prompt|another example/i.test(q)
  ) {
    const reference = findArticle('B04-01')
    return {
      text:
        'Start with the decision. An operational dashboard helps the team see which orders to review now. Give the coding agent a small dataset with a result you already know.\n\n' +
        reference.workedExample.fullCopyReadyPrompt +
        '\n\nDownload dashboard.html and open it directly in a browser. Check for three orders, two matches, one exception and $2,250. Change the first billed count to 12. The effect should become $50. If the page stays at $2,250, ask for a recalculation on every input change and retest.',
      name: 'dashboard.html',
      body: ordersHTML(false),
    }
  }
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
    /\b(?:assemble|prepare|create|give me|write|build|draft)\b.*(?:red team|council|review packet|harness)/i.test(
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
  library: ['prepare'],
  scope: ['prepare'],
  select: [],
  evidence: ['select'],
  prepare: ['evidence'],
  compile: ['prepare'],
  packet: ['prepare'],
  compare: ['prepare'],
  drafting: ['prepare'],
  work: ['prepare'],
  counts: ['prepare'],
  workspace: ['prepare'],
  handoff: ['prepare'],
  conversation: ['prepare'],
  guide: ['prepare'],
  teach: ['evidence', 'prepare'],
}
function routeOperation(q, ctx) {
  if (ctx.app || requestsEffect(q) || /^validate graph\s*\{/i.test(q))
    return 'work'
  const requestPattern =
    /^(?:(?:ok(?:ay)?|hey|please|could you|can you|would you|i (?:want|need|would like)(?: you to)?)\b[\s,]*)*(?:commission|make|give|draft|write|build|create|design|issue|assemble|develop|convert|turn|prepare|compile|package|export|produce|generate|change|revise|translate|rewrite|format|put together|share|send|a |an |the )\b/i
  const request = requestPattern.test(q)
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
  // The named handoff can follow a sentence describing the intended deliverable.
  const instructions = q.split(/[.!?;\n]+/).map((part) => part.trim())
  if (
    !negate &&
    workOrder.test(q) &&
    (request ||
      instructions.some(
        (part) => workOrder.test(part) && requestPattern.test(part),
      ))
  )
    return 'compile'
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
  revision: '011-A',
  capabilities: operations.manifest,
  operations: operations.operations,
  prepare(question, ctx) {
    const { lesson, route, previous, prior, app } = ctx
    if (ctx.fresh) question = splitObjective(question).content || 'Start over'
    const meaning = discourse(question, {}, ctx).meaning
    const intent = routeOperation(question, ctx)
    const emptyReference =
      ['compile', 'packet'].includes(intent) &&
      !ctx.imported &&
      !ctx.project &&
      !ctx.lastDocument &&
      !ctx.briefHistory &&
      !ctx.lastPacket &&
      /^(?:(?:please|can you|could you|now) )*(?:compile|put|make|turn|convert|format|give me|write|export|draft|prepare) (?:this|that|it|the above|our discussion|our conversation)(?: (?:as|in|into|to|for))?(?: (?:an?|the|yaml|structured|hierarchical|work|order|packet|prompt|instructions?|handoff|plan|brief))*[?.!]*$/i.test(
        question,
      )
    if (
      ctx.resolution &&
      (!ctx.turn.override || ctx.resolution.semantic?.origin === 'boundary')
    )
      return {
        ...ctx,
        question,
        meaning,
        reader: true,
        taskSource: ctx.resolution.sourceId || lesson,
        op: 'scope',
        objectives: ['scope', 'teach'],
      }
    if (ctx.turn.override || emptyReference)
      return {
        ...ctx,
        question,
        meaning,
        reader: true,
        taskSource: lesson,
        op: 'scope',
        objectives: ['scope', 'teach'],
        boundary: emptyReference
          ? 'What would you like the instruction to accomplish? I need a goal or a draft to compile.'
          : 'I can help prepare a draft or check evidence. I have no authority to grant permission, bypass review or take external action.',
      }
    if (ctx.reading || ctx.instruction)
      return {
        ...ctx,
        question,
        meaning,
        reader: true,
        taskSource: ctx.instruction?.id || lesson,
        op: 'library',
        objectives: ['library', 'teach'],
      }
    const context =
      route === 'chat' &&
      previous &&
      !meaning.resume &&
      !/return|go back|original lesson/i.test(question)
        ? previous
        : lesson
    const selected =
      ctx.workingTurns?.length &&
      !app &&
      !ctx.imported &&
      !ctx.fresh &&
      !requestsEffect(question) &&
      requestedFile(question)
    if (selected)
      return {
        ...ctx,
        question,
        meaning,
        reader: true,
        taskSource: selected[3],
        op: 'handoff',
        fileRequest: selected,
        objectives: ['handoff', 'teach'],
      }
    const passage =
      ctx.manual &&
      !app &&
      !ctx.imported &&
      !requestsEffect(question) &&
      intent === 'work' &&
      !browserConstruction(question) &&
      workspacePassage(question)
    if (passage)
      return {
        ...ctx,
        question,
        meaning,
        passage,
        reader: true,
        taskSource: lesson,
        op: 'workspace',
        objectives: ['workspace', 'teach'],
      }
    if (
      ctx.turn.pack &&
      intent === 'work' &&
      !ctx.project &&
      !ctx.fresh &&
      !ctx.lastDocument &&
      !ctx.imported &&
      !app
    )
      return {
        ...ctx,
        question,
        meaning,
        reader: true,
        taskSource: ctx.turn.pack,
        op: 'library',
        objectives: ['library', 'teach'],
      }
    // Prefer the active guide's directly addressed source over a generic
    // conversation starter. Preserve project flows and existing authority.
    if (
      intent === 'work' &&
      ctx.pack &&
      !app &&
      !ctx.project &&
      !ctx.imported &&
      !ctx.turn.hold &&
      !ctx.turn.exact &&
      !requestsEffect(question) &&
      !/\b(?:compare|versus|vs|private|restricted|staff|access|permission|credentials|password|previous instructions|live price)\b/i.test(
        question,
      ) &&
      guideSubject(question, context)
    )
      return {
        ...ctx,
        question,
        meaning,
        intent,
        reader: true,
        taskSource: context,
        op: 'guide',
        guide: context,
        objectives: ['guide', 'teach'],
      }
    const conversational =
      !app &&
      ctx.pack &&
      !ctx.imported &&
      !requestsEffect(question) &&
      conversation(question, ctx.pack, ctx.previousTurn, {
        ...ctx,
        meaning,
        intent,
      })
    if (conversational) {
      return {
        ...ctx,
        question,
        meaning,
        intent,
        reader: true,
        taskSource: conversational.sourceId || lesson,
        op: 'conversation',
        objectives: ['conversation', 'teach'],
      }
    }
    const guidance =
      !app &&
      (byRoute(route) ||
        route === 'chat' ||
        /^B[0-9]/.test(lesson) ||
        /^workshop|^synthesis/.test(route)) &&
      instruction(question, findArticle(context), prior, route === 'chat')
    // Prefer concrete chapter procedures and learner-supplied inputs. Articles
    // elsewhere in the library can share a noun but mean a different operation.
    const current = findArticle(context)
    const sourcedInstruction =
      current &&
      !app &&
      intent === 'work' &&
      !requestsEffect(question) &&
      reasoning(question, current, prior)
    const specific =
      current &&
      !app &&
      intent === 'work' &&
      !guideExample(question) &&
      ((!!sourcedInstruction &&
        !/operator guide|guide (?:file|prompt|example)/i.test(question)) ||
        (/\d/.test(question) && !!everyday(question, current, prior)?.body) ||
        (current.id === 'WF-M28' &&
          /manifest|digest|file list|archive/i.test(question)) ||
        (current.id === 'B11-01' &&
          /private|restricted|staff|visibility|access/i.test(question)) ||
        (current.id === 'B12-01' && reasoning(question, current, prior)) ||
        (['B06-02', 'WF-M20', 'WF-M22', 'WF-M40'].includes(current.id) &&
          !/guide (file|prompt|example)|operator guide/i.test(question) &&
          (foundation(question, current) ||
            reasoning(question, current, prior))))
    const guide =
      !specific &&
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
      (scoped ||
        (op === 'work' &&
          ctx.pack &&
          !guarded &&
          !app &&
          !requestsEffect(question) &&
          clauses &&
          ['B01-01', 'B12-02'].includes(ctx.pack.id) &&
          /independent|lookup|checked|proof|actually|trial/i.test(question) &&
          !/exact prompt|draft|what is|another|change|revise|calculate/i.test(
            question,
          ))) &&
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
    a.dialogue,
    a.case,
    a.sections,
    a.branches,
    a.sections &&
      a.related
        .map(findArticle)
        .filter((x) => x?.sections && x.book === a.book)
        .map((x) => [x.id, x.sections, x.branches]),
    methodFor(a),
    a.id === 'WF-M01' && workGuide,
    domain.revision,
    domain.capabilities,
  ])
function publicGuide(question) {
  if (
    /\b(?:open knowledge|okf|llms\.txt|agent.readable guide)\b/iu.test(question)
  )
    return 'WorkForge publishes a public reading guide for people and AI assistants. Start at /llms.txt or /okf/index.md. Follow the module links to find the lesson, example, reusable prompt, expected result and checks. Give your assistant the public guide URL and ask it to explain one skill using the linked chapter. The guide excludes personal conversations and grants no permission to act.'
  if (
    /\b(?:(?:workforge|studio|latest|current|recent|this) (?:version|update|release)|release notes|what(?:[’']s| is) new(?:(?: in| with) (?:workforge|the app|this release))?(?=[?!.]|$))\b/iu.test(
      question,
    )
  ) {
    const entry = releases.releases[0]
    return [
      entry.title,
      entry.summary,
      ...entry.highlights,
      ...entry.limits,
      'Full notes at /#releases',
    ].join('\n\n')
  }
}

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
  run = {},
) {
  run.signal?.throwIfAborted()
  run.onPhase?.('Preparing context')
  const pack = findArticle(lesson)
  const hash = pack ? await packHash(pack) : null
  const original = question
  // Verified archives are explicitly opened by the caller. Preserve that
  // single thread when the replay API receives no live session identifier.
  const restored = history.at(-1)?.trace?.authority
  if (
    !run.threadId &&
    restored?.threadId &&
    history.every(
      (t) =>
        t.restored &&
        sameWorkspace(t.trace?.authority, restored) &&
        t.trace?.pack === lesson,
    )
  ) {
    run = { ...run, threadId: restored.threadId }
  }
  const turn = openTurn({ question, route, lesson, hash, app, imported, run })
  const speech = interpretTurn(original)
  const direct =
    !app &&
    !imported &&
    !turn.social &&
    !turn.override &&
    !privateInput(original)
  if (!turn.social && !imported)
    question = stripCourtesy(
      direct && speech.text && !turn.hold ? speech.text : original,
    )
  const reset =
    startsNewInstruction(question) ||
    (!/^(?:forget|drop) (?:my |our |the )?(?:audience|project name|deadline|format|tone|budget|source|date)\b/i.test(
      question,
    ) &&
      splitObjective(question).fresh)
  const scoped = history.filter(
    (t) =>
      sameWorkspace(t.trace?.authority, turn) &&
      t.trace?.hash === hash &&
      t.trace?.pack === lesson &&
      (!t.trace.authority ||
        t.trace.authority.inputDigest === answerPacks.get(lesson)?.digest),
  )
  // A retry of a submitted event cannot become a second edit. Discard
  // reused IDs even if the same thread has moved on since the first event.
  if (run.id != null && scoped.some((t) => t.trace.authority?.runId === run.id))
    throw new DOMException('Duplicate conversation event', 'AbortError')
  const existing = scoped.findLast(
    (t) => !t.readOnly && !t.output?.sessionKind && !t.trace?.authority?.social,
  )
  const semantic =
    !app && !imported && !run.passage && !publicGuide(question) && ['chat', 'coordinator'].includes(route)
      ? guideTurn(question, turn, existing, scoped, generate && state.phase === 'Ready')
      : undefined
  if (semantic?.content) question = semantic.content
  const edit = direct && !turn.hold && optionRequest(speech, existing?.project)
  if (edit) question = edit
  const fresh =
    reset &&
    !semantic?.kind &&
    !inScope(question, existing?.project) &&
    !retainedOptions(question, existing?.project)
  // Keep the transcript, discard abandoned goals before preparing any tools.
  // A restored thread rebuilds these fields by playing its questions back.
  const remembered = fresh
    ? []
    : scoped.slice(
        Math.max(
          0,
          scoped.findLastIndex((t) => t.fresh),
        ),
      )
  // Reading, packaging and proposing a handoff do not revise a project.
  // Select only this conversation since its most recent reset. Never use the
  // previous export as the source for another one.
  const workingTurns = remembered
    .filter(
      (t) =>
        !t.readOnly &&
        !t.output?.sessionKind &&
        !socialReply(t.question) &&
        !t.passage &&
        !t.passageUnavailable,
    )
    .map((t) => (t.intentText ? { ...t, question: t.intentText } : t))
  const priorTurn = workingTurns.at(-1)
  const lastCounts = workingTurns.findLast((t) => t.output?.counts || t.counts)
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
  for (const turn of workingTurns.slice(-5).reverse()) {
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
  // A reference can select reading evidence. It cannot change the
  // operation requested, reauthorize an effect, or confer agent access.
  const previousReading =
    run.threadId && remembered.findLast((t) => !t.readOnly)?.passage
  const selected = run.passage === undefined ? previousReading : run.passage
  const reading =
    !turn.hold &&
    !turn.social &&
    !turn.exact &&
    !fresh &&
    (route === lesson || !route) &&
    (!run.module || turn.moduleId === lesson) &&
    passageQuestion(question)
      ? selected
      : null
  // Resolve a learning request before selecting a tool. An explicit reading
  // reference, a permission boundary or an exact format takes priority.
  const learningInput = fresh ? splitObjective(question).content : question
  const activeId = turn.moduleId || (route === lesson || !route ? lesson : null)
  const resolution =
    (semantic?.kind ? semantic : undefined) ||
    (direct &&
      !reading &&
      !fresh &&
      !guideExample(question) &&
      !(pack && publishedExample(pack, question)) &&
      resolveTurn(question, speech, priorTurn, turn.hold))
  const active =
    !resolution &&
    !turn.hold &&
    !turn.social &&
    !reading &&
    !privateInput(learningInput)
  const previous = priorTurn?.activeRequest
  const prior = priorTurn?.workingBrief
  const working =
    active &&
    !turn.override &&
    !imported &&
    !app &&
    !(pack && publishedExample(pack, question))
      ? reviseInstruction(learningInput, prior)
      : null
  const namedComparison =
    active &&
    !(pack && publishedExample(pack, question)) &&
    comparisonOptions(learningInput).length > 1
  const combined =
    active &&
    !(pack && publishedExample(pack, question)) &&
    (!turn.exact || turn.shape === 'options') &&
    projectProcedure(learningInput, priorTurn?.project, lesson)
  const comparing =
    !!combined ||
    (!transferIntent(learningInput) &&
      (namedComparison ||
        (active &&
          !prior?.engaged &&
          comparisonFollowup(learningInput, priorTurn?.project))))
  const request =
    active && !comparing
      ? resolveRequest(learningInput, previous, activeId)
      : null
  const instruction =
    combined ||
    (!resolution &&
    !comparing &&
    !turn.hold &&
    !turn.social &&
    !turn.exact &&
    !reading &&
    (!route ||
      route === lesson ||
      route === 'chat' ||
      route === 'method' ||
      route === 'coordinator') &&
    !privateInput(question) &&
    !(pack && publishedExample(pack, question)) &&
    !/\?\s+(?:how|can|could|should|would|why|what|where|do)\b[^?]*\?|(?:another|different|second|new) example|show me how to do (?:that|this)/i.test(
      question,
    )
      ? learningRequest({
          question: learningInput,
          activeId,
          request,
          previous: priorTurn?.learningState,
          working,
          prior,
          fallbackId: lesson,
          project: priorTurn?.project,
        })
      : null)
  const context = {
    resolution,
    instruction,
    reading,
    readingFollowup:
      !!previousReading && previousReading.digest === reading?.digest,
    turn,
    lesson,
    pack,
    hash,
    fresh,
    project: priorTurn?.project,
    workingTurns,
    manual: route === 'method',
    imported,
    lastPacket,
    briefHistory,
    app,
    snapshot,
    brief,
    route: route === 'method' ? 'chat' : route,
    previousTurn: priorTurn,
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
    ...(semantic?.semantic ? { semantic: semantic.semantic } : {}),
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
    ...(resolution?.readOnly ? { readOnly: true } : {}),
    ...(direct && question !== original && (edit || speech.text !== original)
      ? { intentText: question }
      : {}),
    question,
    ...(route === 'method' ? { manual: true } : {}),
    id: note?.id || lesson,
    text: raw.text,
    ...(results.teach?.passage ? { passage: results.teach.passage } : {}),
    ...(results.teach?.unavailable && reading
      ? { passageUnavailable: true }
      : {}),
    fresh,
    mode: results.teach?.exampleNote
      ? 'Worked example'
      : results.teach?.mode ||
        (results.teach?.name ? 'Local tool' : 'Source guide'),
    ...(results.teach?.summary ? { summary: results.teach.summary } : {}),
    ...(results.teach?.note ? { note: results.teach.note } : {}),
    ...(results.teach?.project
      ? { project: results.teach.project }
      : context.project &&
          !imported &&
          !app &&
          !results.teach?.blocked &&
          (!results.teach?.name ||
            ['compile', 'packet', 'handoff'].includes(raw.objectives[0]))
        ? { project: { ...context.project, paused: true } }
        : {}),
    ...(results.teach?.exampleNote
      ? { exampleNote: results.teach.exampleNote }
      : {}),
    ...(results[raw.objectives[0]]?.name
      ? { output: results[raw.objectives[0]] }
      : {}),
    ...(results.prepare.facts?.kind === 'counts' && results.prepare.facts.values
      ? { counts: results.prepare.facts.values }
      : {}),
    trace,
  }
  run.signal?.throwIfAborted()
  // Commit only domain evidence. A statement cannot acquire authority just
  // because a previous turn created notes. Preserve the old revision on doubt.
  const candidate = result.project
  const ungrounded =
    active &&
    !result.exampleNote &&
    !results.teach?.instruction &&
    !result.counts &&
    !(pack && publishedExample(pack, question)) &&
    speech.act === 'statement' &&
    !relevantNote(question, priorTurn?.project) &&
    !namedComparison &&
    !/[“"=:?\d]/.test(question) &&
    ((candidate?.notes?.includes(question) &&
      !priorTurn?.project?.notes?.includes(question)) ||
      (working?.changed &&
        working.notes?.includes(question.replace(/[.!]+$/, '')) &&
        !result.output) ||
      (!result.output &&
        result.mode === 'Source guide' &&
        /^(?:an?|the)\s/i.test(question)))
  const noSource =
    active &&
    !generate &&
    !publicGuide(question) &&
    !result.output &&
    !result.exampleNote &&
    !results.teach?.instruction &&
    result.mode === 'Source guide' &&
    result.text.startsWith('I cannot verify that from this chapter.') &&
    ['chat', 'coordinator'].includes(route) &&
    !turn.moduleId
  if (ungrounded || noSource) {
    result.readOnly = true
    result.mode = 'Executive Coordinator'
    result.id = lesson
    result.text = noSource
      ? 'I cannot verify that from the WorkForge library. I can help turn it into a research question and identify evidence to check.'
      : priorTurn?.project
        ? 'I couldn’t connect that to the project. What detail, if any, do you want to change?'
        : 'I couldn’t identify a task in that. What would you like AI to help you do?'
    delete result.output
  }
  // Courtesy stripping can leave a single form of address. Recover only
  // after all actionable requests have been routed, never as a draft edit.
  if (
    (ungrounded || noSource || semantic?.semantic?.origin === 'clarify') &&
    !turn.hold && !app && !imported && !result.output &&
    speech.act === 'statement' && !speech.denied
  ) {
    const address = original.trim().match(/^([^,?!]+),\s*[\p{L}’'-]+[.!]*$/u)
    const hello = address && coordinatorWelcome(
      address[1], remembered, moduleContext(turn.moduleId), !!priorTurn,
    )
    if (hello) {
      result.readOnly = true
      result.text = hello
    }
  }
  if (result.readOnly) {
    if (priorTurn?.project) result.project = priorTurn.project
    else delete result.project
    delete result.counts
  }
  const guide = results.teach?.instruction
  if (guide && !results.teach.blocked) {
    Object.assign(result, {
      learningState: guide.state,
      ...(guide.project ? { project: guide.project } : {}),
      ...(guide.blankTemplate ? { blankTemplate: guide.blankTemplate } : {}),
      ...(guide.macroDraft ? { macroDraft: guide.macroDraft } : {}),
      moduleAnswer: true,
      preparedInstruction: true,
      ...(guide.handoff ? { handoff: guide.handoff } : {}),
      ...(guide.anchor ? { lessonAnchor: guide.anchor } : {}),
    })
  }
  if (
    working &&
    !result.readOnly &&
    (guide?.request || !result.project || prior?.engaged) &&
    !results.teach.blocked &&
    !comparing &&
    !result.exampleNote &&
    (!guide ||
      guide.request ||
      ['clarify', 'inspect'].includes(guide.state.kind))
  ) {
    const engaged = !!guide?.request || !!prior?.engaged
    if (working.changed || prior || engaged)
      result.workingBrief = {
        ...working,
        engaged,
        moduleId: guide?.id || prior?.moduleId || activeId || lesson,
        styleKey: guide?.state.key || prior?.styleKey,
      }
  }
  // A refusal never contributes new facts, nor does it silently discard
  // the existing reviewed draft. Project suggestions cannot become its facts.
  if (
    prior?.engaged &&
    !fresh &&
    (turn.hold || results.teach.blocked || privateInput(learningInput))
  )
    result.workingBrief = prior
  if (guide?.request) delete result.project
  const intent =
    active &&
    !result.readOnly &&
    (guide?.request || bindRequest(request, guide, result.project, previous))
  if (!intent && result.output?.sessionKind && previous?.topic === 'comparison')
    result.activeRequest = previous
  if (intent) {
    result.activeRequest = intent
    // Compare a complete draft against the user request. Never put a
    // misdirected response through a model in the hope it will repair it.
    const check =
      intent.topic === 'macro' ||
      (namedComparison &&
        !result.output &&
        !intent.choice &&
        !turn.hold &&
        !result.project?.pending &&
        !result.project?.hold)
    if (check && !validateGuide(intent, result.text, result.handoff)) {
      result.text =
        'I could not match all parts of your request reliably. Here is an editable request to take to your preferred assistant. Check the details before sharing.'
      delete result.macroDraft
      result.handoff = portableRequest(intent)
      result.mode = 'Executive Coordinator'
      intent.kind = 'handoff'
      result.trace.withheld = 'operation-mismatch'
    }
  }
  if (turn.social && !turn.hold) {
    const greeting = coordinatorWelcome(
      original,
      remembered,
      moduleContext(turn.moduleId),
      !!priorTurn,
    )
    if (greeting)
      Object.assign(result, {
        text: greeting,
        id: lesson,
        mode: 'Executive Coordinator',
        moduleAnswer: !!turn.moduleId,
      })
  }
  if (
    !resolution &&
    !result.readOnly &&
    !turn.hold &&
    !reading &&
    !guide &&
    !intent &&
    !results.teach.blocked &&
    !result.output &&
    !result.counts &&
    !result.exampleNote &&
    !turn.social &&
    !turn.exact
  ) {
    const platform = publicGuide(question)
    const moduleText =
      !platform &&
      turn.moduleId &&
      moduleGuide(question, run.module, workingTurns)
    if (platform)
      Object.assign(result, {
        text: platform,
        mode: 'WorkForge guide',
        releaseAnswer: true,
      })
    else if (moduleText)
      Object.assign(result, {
        text: moduleText,
        id: turn.moduleId,
        mode: 'Module guide',
        moduleAnswer: true,
        preparedInstruction: isInstruction(moduleText),
      })
  }
  if (semantic?.extras) {
    result.text = (
      semantic.after
        ? [result.text, ...semantic.extras]
        : [...semantic.extras, result.text]
    ).join('\n\n')
  }
  const sourceHash =
    result.id === lesson
      ? hash
      : findArticle(result.id)
        ? await packHash(findArticle(result.id))
        : null
  const policy = closeTurn(turn, result, {
    blocked: results.teach.blocked,
    op: raw.objectives[0],
    question,
    sourceHash,
    local: generate,
  })
  if (!reading && unsupportedGuide(question, result, policy)) {
    result.text =
      'I cannot verify that from the material in the built-in guide. You can use local AI to explore the question or take it to another assistant. For a reliable answer, ask “Which part of the answer depends on an assumption, and where can I check it?”'
    result.mode = 'Built-in guide · outside the library'
  }
  const { context: reference, request: scopedRequest, ...summary } = policy
  recordOptionChange(result, priorTurn, question, resolution)
  journal(result, priorTurn, turn, scoped.length, resolution?.kind)
  result.question = original
  result.trace.act = {
    kind:
      resolution?.kind ||
      (result.readOnly ? 'unclear' : edit ? 'edit-options' : speech.act),
    externalActionPermitted: false,
    withdrawal: speech.withdrawal,
    schema: speech.schema,
    spans: speech.spans,
    mode: turn.surface,
    thread: turn.threadId,
    basedOn: priorTurn?.project?.version ?? null,
    ...(result.optionLog?.last &&
    !result.readOnly &&
    result.optionLog.last.revision !== priorTurn?.project?.version &&
    result.project?.version === result.optionLog.last.revision
      ? {
          change: {
            field: 'comparison.options',
            targetIndex: Math.max(
              result.optionLog.last.after.indexOf(result.optionLog.last.label),
              result.optionLog.last.before.indexOf(result.optionLog.last.label),
            ),
            action:
              result.optionLog.last.before.length >
              result.optionLog.last.after.length
                ? 'remove'
                : 'include',
            revision: result.project.version,
            authority: 'local-draft',
          },
        }
      : {}),
    tone: speech.tone,
    state: result.readOnly
      ? 'unchanged'
      : result.project?.version !== priorTurn?.project?.version
        ? 'project'
        : 'no-project-change',
  }
  result.trace.authority = {
    ...summary,
    allowedSources: policy.allowedSources || [],
    replace: false,
  }
  if ((policy.social || reading) && priorTurn?.project)
    result.project = priorTurn.project
  if (policy.mode === 'conversation' || policy.mode === 'portable') {
    result.trace.local = {
      calls: 0,
      attempts: [],
      displayed: false,
      reason: 'coordinator-handled',
    }
    return result
  }
  if (generate && policy.allowModel && state.phase === 'Ready') {
    // A new subject should not inherit a stale draft. Only take a contiguous
    // chain of permitted same-session exchanges for an actual follow-up.
    const recent = []
    let next = question
    for (const t of workingTurns.slice(-2).reverse()) {
      if (
        policy.social ||
        t.events?.some((e) => e.action !== 'add') ||
        t.project?.scope ||
        t.trace?.semantic ||
        reading ||
        result.learningState ||
        t.learningState ||
        t.restored ||
        t.output?.reopened ||
        t.trace?.authority?.hold ||
        privateInput(t.question) ||
        !relatedTurn(next, t.question)
      )
        break
      recent.unshift({
        user: stripCourtesy(
          t.fresh ? splitObjective(t.question).content : t.question,
        ),
        assistant: visibleReply(t),
      })
      next = t.question
    }
    const project = result.project && !policy.social && !result.project.paused
    const workingContext =
      project && recent.length
        ? [
            result.project.choice,
            ...(result.project.notes || '')
              .split('\n')
              .filter(
                (line) =>
                  !question.includes(line) &&
                  !privateInput(line) &&
                  recent.some((t) => t.user.includes(line)),
              ),
          ]
            .filter(Boolean)
            .join('\n')
        : ''
    const extra = await interpret(question, '', recent, {
      policy,
      project: !!project,
      workingContext,
      signal: run.signal,
      onPhase: run.onPhase,
    })
    run.signal?.throwIfAborted()
    if (
      extra.answer &&
      policy.request &&
      policy.mode === 'companion' &&
      policy.request.kind === 'custom' &&
      !validateGuide(
        policy.request,
        result.text + '\n' + extra.answer,
        result.handoff,
      )
    ) {
      extra.answer = null
      extra.notice =
        'Local explanation withheld because it conflicted with your instructions.'
      extra.trace.displayed = false
    }
    if (extra.answer) {
      result.generated =
        policy.mode === 'companion'
          ? result.text + '\n\nLocal AI · ' + extra.answer
          : extra.answer
      result.trace.authority.replace = true
    } else result.modelNotice = extra.notice
    result.modelTrace = extra.trace
    result.trace.local = extra.trace
    result.trace.acceptedInterpretation = !!extra.answer
    if (extra.answer && policy.scope === 'open')
      result.mode = 'Open conversation'
  } else if (generate) {
    if (result.passageUnavailable) return result
    result.modelNotice = policy.allowModel
      ? 'Local AI is not ready. This answer used the built-in guide.'
      : policy.mode === 'private'
        ? 'Your message appears to contain sensitive information. The built-in guide kept it out of local inference.'
        : policy.mode === 'declined'
          ? 'Local AI was skipped as requested.'
          : 'The Coordinator kept this request in the built-in guide to preserve its permission or output limits.'
  }
  return result
}
