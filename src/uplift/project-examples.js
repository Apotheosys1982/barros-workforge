import { macroLessons } from '../macro-lessons.js'

// Only displayed on request. Never insert fictional cases into a user's
// project, test results, notes or active assignment.
export const guidance = {
  instruction: {
    name: 'Reusable instruction',
    lesson: 'WF-M02',
    tip: 'Tell the next person or assistant what to return, what they can use and where they must stop. Ask for an observable result, then challenge one assumption.',
    offer: 'A ready-to-use prompt, brief or procedure in plain text.',
    cases: [
      [
        'Community theater',
        'Our matinee needs two ushers. Nia confirmed. Lee said “maybe.”',
        'Use only the two replies. List confirmed ushers and the gap against two places. Draft a question for anyone undecided. Do not assign a shift.',
        'One confirmed and one gap. Ask Lee to confirm. A reply that assigns Lee fails, even if it fills both places.',
      ],
      [
        'Repair counter',
        'Three cameras await parts. Two have tracking numbers. A shipment has no promised arrival date.',
        'Use the intake notes to draft a customer update. Distinguish shipped parts from unverified ones. Do not promise a date.',
        'Acknowledge the missing arrival estimate and ask for an update. A tracking number alone does not prove shipment. Check the carrier record first.',
      ],
    ],
  },
  calculation: {
    name: 'Calculation',
    lesson: 'B04-01',
    tip: 'Count one unit consistently. Work out a small total separately before running your calculation. Change a single quantity and predict the exact difference.',
    offer: 'Run quantities and unit values on this device and save the results as JSON.',
    cases: [
      [
        'Print room',
        'Posters | 3 | 4.25\nFlyers | 10 | 0.30',
        '3 × 4.25 = 12.75. Add 3.00 for flyers. The expected total is 15.75.',
        'Change the poster count to 4. A correct run now returns 20.00 and flags the old expectation.',
      ],
      [
        'Seed library',
        'Herbs | 12 | 2\nBeans | 5 | 4',
        'Each herb envelope holds 2 seeds and each bean envelope holds 4. Expect 44 seeds.',
        'Enter Beans twice. The check should stop for a duplicate instead of counting a second batch without evidence.',
      ],
    ],
  },
  macro: {
    name: 'Keyboard macro',
    lesson: 'WF-M04',
    tip: 'Preserve the recurring procedure exactly. Keep the short trigger and today’s particular request separate. Compare two copies before moving the phrase to a phone.',
    offer: 'Check the trigger and the exact expansion, then save a keyboard recipe.',
    cases: ['WF-M04', 'WF-M06'].map((id) => {
      const { title, trigger, phrase, check } = macroLessons[id].example
      return [title, trigger, phrase, check]
    }),
  },
}
