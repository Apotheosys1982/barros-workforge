// A prompt can leave the chapter for another tool. Include the complete sample,
// calculation policy, expected display, revision and delivery constraints in it.
const dashboards = [
  {
    key: 'executive',
    title: 'Executive KPIs',
    goal: 'Show a director whether two branches together met a 90% on-time target.',
    columns: ['Branch', 'Due', 'On time'],
    rows: [
      ['North', 80, 72],
      ['South', 20, 12],
    ],
    rule: 'For each branch divide on-time by due. For the company divide the two sums. Show one decimal percent. Use Unknown for zero due. Reject on-time above due. Compare the unrounded company rate with 90%, including equality.',
    view: 'Label the key performance indicator “On-time deliveries”. Show its numerator, denominator, target line and branch breakdown.',
    result: '84/100 on time · 84.0% · below target',
    edit: ['South', 'On time', 18],
    changed: '90/100 on time · 90.0% · target met',
    why: 'North delivered 90% on time and South 60%. Averaging those percentages gives 75%, which gives the small branch too much weight. Ask for counts beside every rate so you can spot that error.',
  },
  {
    key: 'service',
    title: 'Customer service',
    goal: 'Help a support lead see who has waited too long for a first reply.',
    columns: ['Ticket', 'Status', 'Minutes'],
    rows: [
      ['T1', 'waiting', 14],
      ['T2', 'waiting', 30],
      ['T3', 'waiting', 46],
      ['T4', 'answered', 80],
    ],
    rule: 'Use only waiting tickets for mean minutes and alerts. Late means strictly over 30 minutes. Display one decimal for the mean. If all are answered show No waits.',
    view: 'List waiting tickets longest first with their times and a Late label where applicable. Keep answered tickets available for inspection.',
    result: '3 waiting · 30.0 min mean · late T3',
    edit: ['T3', 'Status', 'answered'],
    changed: '2 waiting · 22.0 min mean · none late',
    why: 'A mean of 30 hides a 46-minute wait. T2 sits exactly on the limit and remains on time. If its status turns late, ask the builder to correct the comparison before changing the display.',
  },
  {
    key: 'crm',
    title: 'CRM pipeline',
    goal: 'Help a sales lead prioritize open deals that need attention without contacting anyone.',
    columns: ['Deal', 'Stage', 'USD', 'Idle days'],
    rows: [
      ['A', 'open', 600, 15],
      ['B', 'open', 250, 14],
      ['C', 'won', 400, 30],
      ['D', 'lost', 900, 20],
    ],
    rule: 'Sum only open deal dollars. Among open deals flag idle days over 14. Calculate closed win rate as won divided by won plus lost. Show Unknown if none closed, otherwise two decimals.',
    view: 'Put the open amount above stage columns. List stale deal IDs separately with idle days. Keep won and lost visible.',
    result: '$850 open · stale A · 50.00% closed win rate',
    edit: ['A', 'Stage', 'won'],
    changed: '$250 open · none stale · 66.67% closed win rate',
    why: 'Winning A changes three views at once. It leaves the pipeline, drops out of follow-up and joins C among two wins in three decisions. A chart that changes only the column has left the summary stale.',
  },
  {
    key: 'sales',
    title: 'Sales reporting',
    goal: 'Help a shop decide whether revenue grew after refunds. Only completed sales belong here.',
    columns: ['Week', 'GrossUSD', 'RefundsUSD'],
    rows: [
      ['W1', 420, 20],
      ['W2', 550, 90],
      ['W3', 490, 15],
    ],
    rule: 'All three weeks are required, one row each, in any order. Subtract refunds from gross within each week. Allow refunds greater than gross for prior sales. Sum the three net values. Compare W3 net against W2 in dollars.',
    view: 'Draw chronological bars from the zero line, extending below it for losses. Print net USD beside each bar. Put gross, refunds and net in a table and show the signed difference separately.',
    result: '$1335 net · W3 change +$15',
    edit: ['W3', 'RefundsUSD', 70],
    changed: '$1280 net · W3 change −$40',
    why: 'W2 has the highest gross sales. Yet its $460 net trails W3 by $15. Changing one refund reverses the conclusion. Ask for the three intermediate net values ($400, $460 and $475 originally) if the chart and the summary disagree. A CRM opportunity is a prospect, so keep its forecast out of this calculation.',
  },
  {
    key: 'inventory',
    title: 'Inventory coverage',
    goal: 'Show a stockroom lead where reservations will take available stock below a minimum.',
    columns: ['Item', 'On hand', 'Reserved', 'Minimum'],
    rows: [
      ['Tape', 20, 8, 15],
      ['Boxes', 24, 4, 20],
      ['Pads', 5, 7, 3],
    ],
    rule: 'Available = on hand minus reserved, including negative values. Gap = maximum of zero and minimum minus available. Flag positive gaps. Never place orders.',
    view: 'List items by largest gap, labeling negative availability as overcommitted. Show the sum of gaps and a row count.',
    result: '2 flagged · 8 units short',
    edit: ['Pads', 'Reserved', 2],
    changed: '1 flagged · 3 units short',
    why: 'Pads has −2 available and needs 5 units to reach 3. Tape needs 3 more. Boxes is exactly at minimum. If the tool clips negative availability at zero, it hides two existing commitments.',
  },
  {
    key: 'cash',
    title: 'Financial reporting',
    goal: 'Let a studio owner compare settled cash with a projection if every pending receipt clears.',
    columns: ['Entry', 'Direction', 'USD'],
    rows: [
      ['A', 'received', '95.25'],
      ['B', 'spent', '110.50'],
      ['C', 'pending', '35.75'],
    ],
    rule: 'Start with zero. Work in integer cents. Accept at most two decimal places. Cash = received minus spent. Forecast = cash plus pending. Format dollars with two decimals and a minus sign for negative balances.',
    view: 'Put cash and forecast side by side with separate labels and an itemized pending list. No transfers.',
    result: '−$15.25 cash · $20.50 forecast',
    edit: ['C', 'Direction', 'received'],
    changed: '$20.50 cash · $20.50 forecast',
    why: 'The forecast already includes C. A forecast of $56.25 after the edit would count C twice. Ask the agent to change its status in place instead of appending a second receipt.',
  },
  {
    key: 'exceptions',
    title: 'Exception management',
    goal: 'Tell a reviewer which shipment mismatches still need attention even when their dollar effects cancel.',
    columns: ['Line', 'Expected', 'Actual', 'Unit USD'],
    rows: [
      ['L1', 8, 11, 12],
      ['L2', 10, 6, 9],
      ['L3', 2, 2, 5],
    ],
    rule: 'Flag each nonzero actual minus expected quantity. Multiply each difference by unit price. Net sums signed effects. Gross sums their absolute values. Keep discrepancies for review only.',
    view: 'Show a flagged-only toggle with signed amounts and text reasons. The summary always covers all rows.',
    result: '2 exceptions · $0 net · $72 gross',
    edit: ['L2', 'Actual', 10],
    changed: '1 exception · $36 net · $36 gross',
    why: 'L1 contributes +$36 and L2 contributes −$36. Asking for gross as well as net prevents two unresolved lines disappearing behind a zero. Changing L2 removes its flag without hiding L1.',
  },
  {
    key: 'workforce',
    title: 'Workforce performance',
    goal: 'Show a training coordinator where teams need additional places in a workshop.',
    columns: ['Team', 'Enrolled', 'Completed'],
    rows: [
      ['Day', 12, 9],
      ['Night', 8, 4],
      ['Weekend', 5, 5],
    ],
    rule: 'Remaining = enrolled minus completed. Overall completion = total completed divided by total enrolled. Reject completions above enrollment. Show one decimal percent and Unknown when enrollment is zero. Use only team totals.',
    view: 'Show labeled completion bars with counts and the largest remaining cohort. Display ties together. Say All complete if no places remain. Make no individual ratings.',
    result: '18/25 complete · 72.0% · largest gap Night 4',
    edit: ['Night', 'Completed', 7],
    changed: '21/25 complete · 84.0% · largest gap Day 3',
    why: 'Day still has three people waiting. Night falls from four to one. You changed the staffing priority without making any claim about individual skill or whether the workshop improved performance.',
  },
  {
    key: 'projects',
    title: 'Project dependencies',
    goal: 'Help a project lead distinguish unfinished work that can start from work waiting on a prerequisite.',
    columns: ['Task', 'Status', 'Needs'],
    rows: [
      ['Draft', 'done', 'none'],
      ['Review', 'open', 'Draft'],
      ['Print', 'open', 'Review'],
      ['Pack', 'open', 'Print'],
    ],
    rule: 'Each task requires either none or one existing task. Reject cycles and missing dependencies. A done task requires a completed prerequisite. Among open tasks, ready means no prerequisite or a done prerequisite. All other open tasks are blocked.',
    view: 'Draw labeled links between tasks. Include a text list of ready and blocked tasks with each reason. Do not start tasks automatically.',
    result: '1 done · ready Review · 2 blocked',
    edit: ['Review', 'Status', 'done'],
    changed: '2 done · ready Print · 1 blocked',
    why: 'Completing Review releases Print. Pack still depends on Print. A “75% ready” card cannot tell the lead which task to assign. Try making Draft depend on Pack and look for a cycle warning.',
  },
  {
    key: 'documents',
    title: 'Document processing',
    goal: 'Show a document reviewer where text extracted from a scan needs comparison with the original page.',
    columns: ['Page', 'Source code', 'Extracted code'],
    rows: [
      ['P1', 'O7', '07'],
      ['P2', '004', '004'],
      ['P3', 'B8', 'unreadable'],
    ],
    rule: 'Treat codes as case-sensitive text. Preserve leading zeroes. Classify the literal extracted value unreadable separately. Count exact matches and differences among readable rows. Queue both differences and unreadable pages for human review.',
    view: 'Display source and extracted strings in adjacent labeled cells. Spell out letter O and digit zero for P1 while they differ. Preserve originals on reset. No automatic replacement.',
    result: '1 match · 1 different · 1 unreadable · 2 to review',
    edit: ['P3', 'Extracted code', 'B8'],
    changed: '2 matches · 1 different · 0 unreadable · 1 to review',
    why: 'P1 differs by one character and P3 has no usable extraction at first. Treating them as a single error conceals which page needs a better scan. This comparison starts with supplied text and performs no image recognition.',
  },
  {
    key: 'operations',
    title: 'Operational intelligence',
    goal: 'Show the shift lead where unfinished work is growing even when the whole operation looks steady.',
    columns: ['Desk', 'Starting', 'Arrivals', 'Finished'],
    rows: [
      ['East', 6, 8, 4],
      ['West', 12, 3, 7],
      ['Central', 2, 4, 4],
    ],
    rule: 'Ending = starting plus arrivals minus finished. Reject negative endings. Change = ending minus starting. Flag every desk with a positive change. Sum ending and signed change across all desks.',
    view: 'Compare starting and ending counts by desk with labeled paired bars beginning at zero. Name every growing queue and its change.',
    result: '20 remaining · change 0 · growing East +4',
    edit: ['East', 'Finished', 9],
    changed: '15 remaining · change −5 · none growing',
    why: 'East initially rises from 6 to 10 while West falls from 12 to 8. An unchanged overall total can conceal a bottleneck. This identifies a place to investigate, without inventing an explanation for the delay.',
  },
]

function browserBrief(spec) {
  const { key, title, goal, columns, rows, rule, view, result, edit, changed } =
    spec
  const change =
    'Change only ' + edit[1] + ' on ' + edit[0] + ' to ' + edit[2] + '.'
  const file = key + '.html'
  const prompt = [
    'Build an editable ' + title.toLowerCase() + ' dashboard. ' + goal,
    'Start with these fictional rows. The first field is a unique ID.\n' +
      [columns, ...rows].map((row) => row.join(' | ')).join('\n'),
    rule +
      ' Require all fields. Reject duplicate IDs, invalid categories and negative inputs. Use whole numbers for numeric inputs unless decimals are specified. Show the error beside the field and withhold the summary until corrected.',
    view +
      ' Use a readable phone layout, keyboard controls, visible labels and text alongside color.',
    'Recalculate from the rows on every edit. Initial display — ' +
      result +
      '. ' +
      change +
      ' Expect ' +
      changed +
      '. Restore original data must bring back the first display. Do not hardcode the answers.',
    'Return one complete offline ' +
      file +
      ' file with inline CSS and JavaScript, no network or outside actions. Explain how to open it locally and repeat those checks. List anything you could not run.',
  ].join('\n\n')
  return { ...spec, file, change, prompt }
}

const spreadsheet = {
  key: 'spreadsheet',
  title: 'Spreadsheet dashboard',
  file: 'supplies.xlsx',
  goal: 'Give a supplies coordinator an editable workbook that calculates the cost of filling each shortage.',
  columns: ['Item', 'Needed', 'Counted', 'Unit USD', 'Gap', 'Cost USD'],
  rows: [
    ['Pens', 12, 9, '1.50'],
    ['Pads', 8, 10, '3.00'],
    ['Tape', 6, 2, '2.25'],
  ],
  edit: ['Tape', 'Counted', 5],
  change: 'Change C4 from 2 to 5.',
  result: '7 units short · $13.50 total',
  changed: '4 units short · $6.75 total',
  why: 'Pens needs three units at $1.50. The two extra pads cannot replace missing tape. MAX keeps the pad gap at zero. Raising the tape count to five leaves one roll to buy. Inspect the formula bar in F4 to see whether the references moved to row 4 when the formula was copied.',
}
spreadsheet.prompt = [
  'Build a macro-free supplies.xlsx spreadsheet. ' + spreadsheet.goal,
  'Create a sheet named Supplies. Enter these fictional headers at A1 through F1 and the values below in A2 through D4.\n' +
    [spreadsheet.columns, ...spreadsheet.rows]
      .map((row) => row.join(' | '))
      .join('\n'),
  'Allow nonnegative whole counts and prices with up to two decimals. Highlight editable cells and label their columns as inputs in a note beside the table. Reject invalid edits. Use these live formulas in E2 and F2. Fill down through row 4 with relative references.\nE2  =IF(COUNT(B2:C2)=2,MAX(B2-C2,0),"")\nF2  =IF(COUNT(D2:E2)=2,ROUND(D2*E2,2),"")',
  'Write Total in A5. Use E5  =IF(COUNT(B2:D4)=9,SUM(E2:E4),"Check inputs") and F5  =IF(COUNT(B2:D4)=9,SUM(F2:F4),"Check inputs"). Show dollars to two decimals. Add a labeled bar chart of cost by item excluding totals. Fit columns to content.',
  'Expect ' +
    spreadsheet.result +
    '. ' +
    spreadsheet.change +
    ' Expect ' +
    spreadsheet.changed +
    '. Clear C4 and both totals should say Check inputs. Explain how to inspect the formulas and reopen the saved workbook. No external links or macros. If you cannot create the file, provide exact cell instructions and say so.',
].join('\n\n')

export const briefs = [...dashboards.map(browserBrief), spreadsheet]
