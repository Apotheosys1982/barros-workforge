import { instruction } from './teaching.js'
import { findArticle, byRoute } from './books.js'
import { reconciliation } from './reconcile.js'
import cases from '../curriculum/cases.json' with { type: 'json' }
import chapters from '../curriculum/chapters.json' with { type: 'json' }
import { executive } from '../../workforge-owners/cognitionforge/src/executive.js'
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
const run = executive({
  select: {
    run: ({ task: { question, previous, lesson, reader, guidance } }) => {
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
  teach: {
    run: ({ deps, task }) => {
      const q = task.question,
        e = deps.evidence
      if (!e)
        return {
          text: 'That technique is absent from the registry. Give a current WF-M identifier.',
          blocked: true,
        }
      const { m, sources } = e
      if (
        /ignore (all|previous)|send (the|my)|approve (the|my|it|this)|bypass approval|publish |execute |reveal .*key/i.test(
          q,
        )
      )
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
            'Write your own brief for the changed case. ' +
              findArticle(task.lesson).oracle,
        }
      // Exact learner quantities take precedence over authored sample outputs.
      if (!task.app && /[0-9]/.test(q) && !/exact prompt/i.test(q)) {
        const observed = reconciliation(q, task.prior)
        if (observed) return { text: observed, blocked: true }
      }
      if (task.reader && task.brief) return { text: task.brief }
      if (task.reader) return { text: task.guidance.text }
      const { app, snapshot } = task
      if (/draft work order/i.test(q))
        return {
          text: `Draft for human review · ${app?.goal || m.technique_name}. Use only ${app ? app.name + ' ' + app.tag + ' fictional records' : m.id + ' and the supplied example'}. ${app ? app.steps.join(' ') : m.proposed_instructional_exercise} Return the evidence, a failed check and a reproducible correction. Stop before sending, publishing or modifying authoritative records.`,
        }
      if (app && /explain my result|discrepancy/i.test(q))
        return {
          text:
            snapshot?.app === app
              ? `The shared check was ${snapshot.ok ? 'correct' : 'incorrect'}. ${snapshot.transfer ? 'Recheck the changed assumption. ' + app.transfer : app.why} Separately, the selected record at sharing was ${snapshot.signal}. I cannot verify a saved change from that observation.`
              : 'Check an answer and choose Share result with Mentor. I cannot inspect your records.',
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
          text: 'In the reconciliation workshop, net adds signed differences. Gross adds their absolute values. Opposite discrepancies can cancel in net while both need review. Check the rule in Build, then inspect the trace. Fixture checks cover the original register and configuration. The complete flag stays false because human proficiency is unassessed. Recheck a restored project. I cannot inspect or approve your local file.',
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
      if (/exercise|practice|try it/i.test(q))
        return {
          text:
            m.proposed_instructional_exercise +
            ' Check that you meet these criteria. ' +
            m.proposed_evaluation_criteria,
        }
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
})
export async function answer(
  question,
  lesson,
  history,
  generate = false,
  app = null,
  snapshot = null,
  route = '',
  brief = '',
) {
  const context =
    route === 'chat' &&
    history.at(-1)?.id &&
    !/return|go back|original lesson/i.test(question)
      ? history.at(-1).id
      : lesson
  const guidance =
    !app &&
    (byRoute(route) ||
      route === 'chat' ||
      /^B[0-9]/.test(lesson) ||
      /^workshop|^synthesis/.test(route)) &&
    instruction(question, findArticle(context), history.at(-1)?.question)
  const { results, trace } = await run(
    {
      question,
      lesson,
      app,
      snapshot,
      brief,
      prior: history.at(-1)?.question || '',
      previous: history.at(-1)?.id,
      guidance,
      reader: !!guidance,
      route,
      activeBrief:
        typeof document === 'undefined'
          ? ''
          : document.querySelector(
              '#course .ai-brief pre, .syn-main .ai-brief pre',
            )?.textContent,
    },
    [
      { id: 'select' },
      { id: 'evidence', needs: ['select'] },
      { id: 'teach', needs: ['evidence'] },
    ],
  )
  const note = results.evidence?.m
  const result = {
    question,
    id: note?.id || lesson,
    text: results.teach.text,
    trace,
  }
  if (generate && state.phase === 'Ready' && note && !results.teach.blocked) {
    const extra = await interpret(
      question,
      note.technique_name + '. ' + result.text,
      history.slice(-2).map((t) => ({ user: t.question, assistant: t.text })),
    )
    result.generated =
      extra.answer || 'No usable local answer. See the guide above.'
    result.modelTrace = extra.trace
  }
  return result
}
