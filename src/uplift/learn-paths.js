// A path is a suggested sequence of existing modules, never a permission check.
// Keep titles, source material, examples and stable routes in their owning library.
import { findModule } from '../module-guide.js'

function path(id, title, roles, rationale, prerequisites, sequence) {
  const moduleIds = Object.keys(sequence)
  if (![...moduleIds, ...prerequisites].every(findModule))
    throw Error('A suggested lesson is unavailable.')
  return { id, title, roles, rationale, prerequisites, moduleIds, why: sequence, optional: true }
}

export const roles = [
  path(
    'generalist',
    'Generalist',
    ['Learner', 'Independent professional'],
    'Find a useful question, develop an idea and decide what you can safely reuse.',
    [],
    {
      'B01-01':
        'Try starting with the part you cannot explain yet. Notice which extra detail changes the answer.',
      'WF-M01': 'Save the instruction that worked. Try it again with a new subject before trusting it.',
      'WF-M03': 'Start a fresh conversation from a short record of facts and open decisions.',
      'B12-02': 'Separate a suggestion from the file or action you can actually inspect.',
      'WF-M25':
        'Find out whether another assistant can reproduce the work from your instructions alone.',
    },
  ),
  path(
    'owner',
    'Small-business owner',
    ['Owner', 'Founder'],
    'Choose one recurring task and test whether delegating part of it helps.',
    ['B01-01'],
    {
      'WF-M02': 'Specify who needs the output and which promises only you can make.',
      'B04-02': 'Define a useful number. Two reports can disagree because they count different events.',
      'B07-01': 'Turn a repeated decision into a procedure that pauses when information is missing.',
      'B11-03': 'Decide which facts can stay on your device and which tasks need another tool.',
      'B12-02': 'Show a colleague the original request, what the tool returned and what you corrected.',
    },
  ),
  path(
    'frontline',
    'Frontline worker',
    ['Service desk', 'Operations'],
    'Handle routine requests consistently and know when to ask a supervisor.',
    ['B01-01'],
    {
      'B05-01': 'Check a reference number against a source before it enters a record.',
      'B05-02': 'Keep both values visible when documents disagree. Flag the decision for a person.',
      'WF-M04': 'Turn a reliable check into a reusable sequence. Keep customer details out of it.',
      'WF-M05':
        'Expand the sequence in a blank draft and inspect the final step before adding today’s facts.',
      'B04-03': 'Practice distinguishing a case that needs attention from one you can close.',
    },
  ),
  path(
    'manager',
    'Manager or champion',
    ['Manager', 'Champion'],
    'Test a team proposal, identify the decision owner and design an accountable handoff.',
    ['WF-M02'],
    {
      'WF-M10': 'Challenge the proposed measure by changing its denominator.',
      'WF-M31': 'Compare operational and customer concerns before settling on a pilot.',
      'WF-M40': 'Ask which claims came from a simulation and which have independent support.',
      'WF-M19': 'Make a clear decision about what may be delegated and who can approve the result.',
      'WF-M13':
        'Specify the deliverable, authority, stopping conditions and evidence for a small trial.',
    },
  ),
  path(
    'builder',
    'Technical builder',
    ['Developer', 'Analyst'],
    'Turn an idea into a testable tool and prepare a way back if a change fails.',
    ['WF-M02'],
    {
      'B03-01': 'Name the browser behavior you expect before asking for code.',
      'B04-01': 'Design one small dataset with a known answer and an error the tool should catch.',
      'WF-M29':
        'Separate what a model proposes from the tools and limits that actually execute the work.',
      'B11-01': 'Decide where a tool can run. Identify who can see its inputs and who can update it.',
      'B03-02': 'Reopen the last working artifact and repeat the same check before replacing it.',
    },
  ),
  path(
    'facilitator',
    'Facilitator',
    ['Instructor', 'Team coach'],
    'Teach someone to reproduce a useful result from their own starting point.',
    ['B01-01'],
    {
      'B12-01': 'Demonstrate a weak instruction, then change one condition and explain the improvement.',
      'WF-M07': 'Give a learner a partial example and let them choose the next revision.',
      'WF-M34': 'Ask reviewers to check independently before sharing their conclusions.',
      'WF-M17': 'Turn a mistake into a test another learner can repeat with different facts.',
      'WF-M25': 'Change the task and assistant. Ask the learner to explain what still works and why.',
    },
  ),
]

export const fieldwork = [
  [
    'Name the records',
    'Before giving an agent a task, define the things it can refer to and their relationships. In a library, a title can have several copies. A loan belongs to one copy. Two loans for distinct copies can be valid. A second open loan for the same copy needs a check. This vocabulary and its rules form a small ontology.',
    'T05.01',
  ],
  [
    'Choose where work happens',
    'Use a fixed rule to test whether a copy already has an open loan. Use a language model to explain the exception. Try the built-in guide first. For an optional on-device explanation, open Local AI in chat, review the download and device limits, and enable it only if suitable. A downloaded model does not gain access to a lending system.',
    'B11-03',
  ],
  [
    'Move the procedure',
    'Ask a second agent to use the same anonymized loan records, tool permissions and expected results. Replace product-specific buttons with a description of the input and output. Keep write access off. A harness sets those tool boundaries and records what actually ran.',
    'WF-M25',
  ],
  [
    'Check the boundary',
    'If an approved hosted assistant is needed, prepare only the minimum authorized fields. Inspect them before transferring the request yourself. Exclude patron names. Stop if a connector requests wider access than the task needs.',
    'WF-M30',
  ],
  [
    'Deploy a reversible trial',
    'Save the working version first. Run a separate copy with one valid loan and one duplicate. Have someone else compare the results against the written rule. If both pass, restore the last copy and keep the failing records as a regression test.',
    'B03-02',
  ],
]
