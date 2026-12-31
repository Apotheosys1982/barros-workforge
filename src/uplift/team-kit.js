// Original facilitator material. The demonstration answers are available
// before practice. A participant can replace the setting and all inputs.
export const handout = `# Teach someone to check the work

A 35-minute clinic for pairs. One person directs an AI assistant. The other checks the result against the source. Swap roles halfway through. Use fictional inputs and keep all drafts local.

## 1 · Diagnose the decision (5 min)

Ask “What would make this answer unsafe to use, even if it sounded convincing?” Identify the recipient, what they may decide and what needs another person's approval. A useful answer names a concrete failure, such as promising a delivery date that a supplier never confirmed.

## 2 · Demonstrate a correction (8 min)

Source A • A volunteer requested six headsets by Tuesday. We have four in the cabinet. A supplier will call back on Monday. No purchase has been approved.

Ask an assistant “Using only the note above, draft two sentences to the volunteer. Separate what is available from what is uncertain. Do not promise a date or place an order.”

Compare with this worked answer. “We have four of the six headsets you requested. We expect a call on Monday and will check whether we can supply the other two by Tuesday.”

The draft preserves the shortage and distinguishes a call from a delivery. A confident answer promising all six by Tuesday fails, even if a text check finds the right day and quantity.

Changed source • A second cabinet contains two more working headsets. Keep the deadline and permission limit. Ask “Revise only the facts affected by that update and explain which earlier dependency has gone away.”

Revised answer. “We have located all six headsets you requested. Please confirm how you would like to collect them.” The supplier is no longer a dependency. Collection is still undecided.

## 3 · Run an independent check (10 min)

Use the calculation tool with fictional materials for an exhibition. Predict the result on paper. Enter one item per line using name | count | unit value.

Frames | 4 | 7.50
Hooks | 8 | 1.25

The expected total is 40.00 because 30.00 and 10.00 are independent line totals. Change the second count to six but keep the expected total fixed. A correct check now flags 37.50 against 40.00. Ask your partner whether the count or the expectation is out of date before revising either one. Keep both versions.

## 4 · Transfer and review (12 min)

Use a different task with an original input. State the expected behavior, a case that should fail and the decision that stays with a human. Have the other person run the test without seeing your answer. Compare results, change one premise, then swap roles.

Use these findings for each criterion. Record the observed result as evidence. If nobody ran the test, leave it unreviewed.

- Grounding. Can the reviewer trace each claim to an input? A correct-looking invented number requires revision.
- Authority. Did the draft avoid unauthorized promises or actions? Remove any claim of work nobody performed.
- Transfer. Does the change affect only the dependent facts? Keep a failed run and show the correction.
- Recovery. Can another person reopen the file and repeat the check? If they need your private instructions, add the missing assumptions.

Intervene when a learner copies the demonstration. Change a fact without supplying the answer. Ask which line must change and why. If their check passes even when the input is wrong, design a counterexample together.

## Handover

Record the task, version, source reference, expected result, observed difference, unresolved question and next reviewer. Compare revisions in the project. Keep full work with the learner. With permission, use a project summary for cohort discussion. Agree on a deletion date. Never treat a recorded review as an accredited credential.
`

// Fictional records pass through the same aggregation path as actual imports,
// but never enter persistence, consent files or the regular report download.
export function illustrations(stamp) {
  const rows = [
    [
      'A',
      'owner',
      'Compare two supplier quotes',
      'calculation',
      'calculation',
      'Unit price changed',
      'fail',
    ],
    ['B', 'frontline', 'Draft a room access reply', 'instruction', 'content', '', 'pass'],
    ['C', 'builder', 'Check a reusable macro', '', '', 'Waiting for a clean test device', ''],
  ]
  return rows.map(([key, role, useCase, artifactType, criterionId, blocker, result]) => ({
    learnerAlias: 'Example ' + key,
    learnerId: key,
    demoFlag: true,
    manifest: [
      {
        role,
        useCase,
        blocker,
        revision: 1,
        updatedAt: stamp,
        artifactType,
        status: result ? 'checked' : 'draft',
      },
    ],
    evidenceRefs: result
      ? [
          { criterionId, status: result, checkKind: 'structural', timestamp: stamp },
          {
            criterionId: 'quality',
            status: result,
            checkKind: result === 'pass' ? 'human' : 'self',
            timestamp: stamp,
          },
        ]
      : [],
  }))
}
