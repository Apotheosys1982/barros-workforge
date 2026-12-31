import { esc } from './shared.js'
import { currentEvidence, currentArtifact } from './project-model.js'
import { priority } from './plan.js'
import { findModule } from '../module-guide.js'

// In-process queries over the same selected records. No write permission,
// history import, worker input or inferred judgments.
export function inspect(ctx) {
  const { project: p, data } = ctx
  const answers = []
  const add = (question, text, dest, action) => answers.push({ question, text, dest, action })
  const m = findModule(data.lesson)
  const count = data.notes.filter((n) => n.moduleId === data.lesson).length
  add(
    'Where did I leave off?',
    m.title +
      ' is your selected lesson. You have ' +
      count +
      ' linked ' +
      (count === 1 ? 'note.' : 'notes.') +
      ' Open the passage to see its source and discuss it without sending your notebook.',
    'tutor',
    'Open lesson tutor',
  )
  if (p) {
    const a = currentArtifact(p),
      e = currentEvidence(p)
    const fail = e.filter((r) => r.checkKind === 'structural' && r.status === 'fail')
    const review = e.findLast((r) => r.checkKind === 'human')
    const last = p.revisions.at(-2)
    add(
      'What still needs checking?',
      p.objective +
        ' · Revision ' +
        p.revision +
        '. ' +
        (!a
          ? 'There is no run on this revision. Previous checks cannot verify your edits.'
          : (fail.length
              ? 'Unresolved checks — ' + fail.map((f) => f.rationale).join(' ')
              : 'The recorded structural checks passed. Test your counterexample before relying on the result.') +
            ' ' +
            (review
              ? 'Last human finding — ' + review.status + '. ' + review.rationale
              : 'No human review is recorded for this run.') +
            ' Source file ' +
            a.sha256.slice(0, 12) +
            '.'),
      'project',
      'Review this revision',
    )
    if (last) {
      const different = [
        'objective',
        'constraints',
        'steps',
        'type',
        'trigger',
        'content',
        'reference',
        'expected',
        'linkedModuleIds',
        'scaffoldStage',
      ].filter((k) => JSON.stringify(last[k]) !== JSON.stringify(p[k]))
      add(
        'What changed in my brief?',
        'Compared with revision ' +
          last.revision +
          ', the following changed — ' +
          different
            .map(
              (k) =>
                ({
                  linkedModuleIds: 'lessons',
                  scaffoldStage: 'guidance',
                  steps: 'test cases',
                  expected: 'expected result',
                })[k] || k,
            )
            .join(', ') +
          '. Use the revision history to compare the actual text.',
        'project',
        'Open revision history',
      )
    }
  } else
    add(
      'What can I build here?',
      'Prepare an instruction with explicit limits, total line items against your own estimate or check the exact characters in a keyboard expansion. Start with your own objective.',
      'project',
      'Start a project',
    )
  if (data.plans.length) {
    const first = [...data.plans].sort((a, b) => priority(b)[0] - priority(a)[0])[0]
    add(
      'Which workflow should I review first?',
      first.workflow +
        ' — ' +
        priority(first)[1] +
        '. Your baseline is ' +
        first.baseline +
        '. Compare using your measurement plan — ' +
        first.measurementPlan +
        '.',
      'plan',
      'Review the ranking',
    )
  }
  add(
    'What would I share?',
    'Personal files contain the selected items and their history. A facilitator summary is separate and requires your preview and consent. Neither action sends anything automatically.',
    'portfolio',
    'Inspect export choices',
  )
  return answers
}
export function guidance(ctx) {
  return (
    '<details class="ul-guide"><summary>Ask about my workspace</summary><p class="ul-muted">Built-in guide · Reads your saved selection on this device. Changes in the editor appear after you save.</p>' +
    inspect(ctx)
      .map(
        (a) =>
          '<details><summary>' +
          esc(a.question) +
          '</summary><p>' +
          esc(a.text) +
          '</p><a href="#studio/' +
          a.dest +
          '">' +
          esc(a.action) +
          ' →</a></details>',
      )
      .join('') +
    '</details>'
  )
}
