// Companion examples keyed to the articles in the single course library.
// These are teaching cases, never live records or evidence of a completed action.
const examples = new Map()
function add(id, subject, title, why, example, prompt, result, repair) {
  examples.set(id, {
    subject,
    lesson: Object.freeze({ title, why, example, prompt, result, repair }),
  })
}

add(
  'B01-01',
  /\b(?:operating (?:cycle|method|methodology|process)|direct ai|use ai at work|turn (?:a |my )?conversation into (?:a |an )?(?:plan|tool|workflow|system)|from (?:an? )?(?:conversation|idea) to (?:an? )?(?:result|workflow|system)|nine stages|converse and conceive)\b/,
  'From a conversation to a working change',
  'A conversation helps you discover the work. A written instruction lets someone else repeat it. A real result needs a separate check. Even a fluent answer can skip a condition you care about.',
  'A librarian says, “The desk keeps chasing books that came back.” Loan L1 has a return scan. L2 has none. A missing scan could reflect a broken scanner. The first useful product is a list to inspect.',
  'Converse with me about this request, then propose a change. Our desk chases returned books. L1 has a return scan. L2 has none. Consider a scanner failure. Write a rule, assign the work, show the result, explain how a second person can check it and save the rule for next time. No messages.',
  'Converse → locate the unwanted reminders. Conceive → produce a review list. Deliberate → consider missing scans. Compile → list only loans without scans. Dispatch → assign an analyst. Execute → list L2 for review. Verify → a second person checks the returns tray. Preserve → save the rule with both sample rows. Iterate → add a scanner outage warning.',
  'If a reply calls L2 overdue, point out that no due date was supplied. Ask for the same workflow with a new scan on L2. The list now has no entries.',
)

add(
  'WF-M01',
  /\b(?:voice (?:dictation|prompt|instruction|input)|speech to text|dictat(?:e|ing|ion)|speak (?:a |my )?(?:prompt|request)|talk to (?:an? )?(?:ai|assistant))\b/,
  'Turn a spoken thought into a useful draft',
  'You can describe the situation in ordinary words before deciding on a format. Treat the transcript as a rough note. A tiny error in a date, a number or the word “don’t” can reverse an instruction.',
  'A community kitchen moves collection from Tuesday to Thursday at noon. The organizer wants volunteers to confirm privately. No public announcement is authorized.',
  'I’m thinking aloud. Pickup changed from Tuesday to Thursday at noon. Volunteers should reply to the organizer privately. Give me a warm two-sentence draft, keeping the change clear. Do not post it.',
  'Pickup has moved from Tuesday to Thursday at noon. Please let the organizer know privately whether you can make it, and thank you for helping!',
  'Read the transcript against the source before using the draft. To shorten it, say “Keep both days, noon and the private reply. Use one sentence.” A suitable revision is “Pickup moved from Tuesday to Thursday at noon, so please confirm privately with the organizer.”',
)

add(
  'WF-M02',
  /\b(?:buyer specific|commercial (?:offer|outreach)|client outreach|business development|sales outreach|prospect(?:ing)?|paid pilot|business pitch)\b/,
  'Start a proposal with the buyer’s decision',
  'A useful proposal connects a problem the buyer actually described to a small paid piece of work. A demonstration shows what a tool can do with sample records. It cannot establish how much this buyer will save.',
  'A repair shop says technicians wait for parts updates. It invited proposals last month. The team can demonstrate a sample parts queue. Nobody has confirmed that the invitation is still open.',
  'Draft a short note to a repair manager. They reported delays getting parts updates. We can show a fictional parts queue and offer a paid review of one handoff. Ask whether the prior invitation is current. Make no savings claims and do not send.',
  'Are you still considering proposals for faster parts updates? I can show how a sample queue flags missing updates, then scope a paid review of one handoff from parts desk to technician.',
  'Before any authorized outreach, verify the invitation, recipient, prior contacts and supporting links. Record transmission separately from delivery and reply. A friendly acknowledgment establishes interest at most. It cannot establish a contract or revenue.',
)

add(
  'WF-M03',
  /\b(?:rehydrat\w*|context (?:recovery|hierarchy|precedence|package|window|between sessions|across (?:chats|sessions|assistants|tools)|into (?:a|another) (?:new )?(?:chat|session))|contradictory instructions|conflicting instructions|new chat|start over in (?:a |another )?chat|keep (?:a |the |my )?(?:same )?context|lost (?:my )?context|restore context|recover context|standing instructions)\b/,
  'Carry a decision into a fresh conversation',
  'Context is the specific material an assistant can use now. Give a new assistant the current decision, standing limits, approved specification and relevant source revision first. Then supply observations, older notes and advice with their dates. Retrieval alone gives nobody permission to act.',
  'The current owner says to prepare a local sample. Spec v3 prohibits uploads. Build 8 opens offline. An old memo suggested sharing a public link. A reviewer wants live examples.',
  'Resume this project from the following facts. Current owner decision is a local sample. Spec v3 prohibits uploads. Build 8 opens offline. Old memo proposed public sharing. Reviewer prefers live examples. State the controlling scope, unresolved question and next safe action. Retain superseded ideas as history.',
  'Prepare a local sample of Build 8 under v3. Public sharing remains outside scope. Opening offline is observed. Behavior after editing is unknown. Next, change one synthetic row locally and reopen the file. Retain the old memo and reviewer preference as background.',
  'When a decision changes, give the receiving assistant the exact change and everything still binding. “Use Build 9. Keep local-only scope. The Build 8 observation needs repeating.” Recheck the new summary before relying on it.',
)

add(
  'WF-M04',
  /\b(?:flatten(?:ed|ing)? (?:a |my )?(?:prompt|workflow|macro)|pascal ?case|semicolon(?:s| separated)?|(?:what is a |how (?:to|do i) use (?:a )?)macros?|macro prompting|prompt shortcut|activation string)\b/,
  'Compress the steps without losing judgment',
  'A flattened macro is a short text reminder for a known procedure. PascalCase capitalizes the first letter of each word so you can still see boundaries. A pair of at signs marks the start in this fictional example. Semicolons divide the instructions. None of these characters installs a command.',
  'A museum repeatedly turns gallery notes into draft labels. Note N6 calls a cup “possibly local”. Removing “possibly” would turn an interpretation into a claim.',
  'Create a compact, reusable text instruction for drafting a museum label. Preserve source and uncertainty. Stop if the note is missing. Expand the instruction in ordinary language and use it on N6, “cup, possibly local”. Keep the result a draft.',
  '@@LabelStudy;ReadNote;KeepUncertainty;CiteNote;HoldIfMissing;DraftOnly;\nRead the supplied note. Keep uncertainty. Cite it. Stop if absent. Produce only a draft.\nDraft label · Cup, possibly of local origin (N6).',
  'Paste the expansion alongside the shorthand in a fresh chat. Replace N6 with N7, “maker unknown”. A faithful label leaves the maker unknown. A shorter string alone cannot guarantee fewer model tokens or better answers.',
)

add(
  'WF-M05',
  /\b(?:apple (?:text|keyboard|shortcuts?)|shortcuts? (?:for|on) (?:my |an? )?(?:phone|iphone)|phone shortcut|text replacement|text shortcut|typing shortcut|keyboard shortcut|iphone (?:shortcut|keyboard|macro)|mobile macro)\b/,
  'Keep a useful prompt on your phone',
  'Text replacement is a keyboard convenience. Your phone expands a short trigger into a longer instruction in a text field. The receiving app sees the resulting text. It still needs today’s facts.',
  'For a public event schedule, save a reusable reminder to separate confirmed rooms from provisional ones. Keep the reminder free of personal data because it may appear in other apps.',
  'Read this schedule. Separate confirmed rooms from provisional rooms, cite the booking code, and leave missing times unknown. Draft only. R8 is confirmed in Elm at 10 AM. R9 is proposed in Ash with no time.',
  'Confirmed · R8, Elm, 10 AM. Provisional · R9, Ash, time unknown.\nOn iPhone, open Settings → General → Keyboard → Text Replacement. Add the first three sentences as the phrase and use an unusual shortcut such as zzrooms. In a blank note, type the shortcut and a space. Check the expanded words before adding today’s bookings.',
  'If ordinary typing expands accidentally, change the shortcut. If expansion is unavailable, paste the saved phrase. Remove yesterday’s rows from the saved text so a new draft cannot inherit an old booking.',
)

add(
  'WF-M06',
  /\b(?:activation (?:phrase|code)|tool permission|command registry|installed capability|acquire (?:a )?(?:tool|capability)|capability acquisition)\b/,
  'Find the difference between asking and acting',
  'A tool gives software a defined operation. A permission limits who may use it and on what. A model can describe an action even when neither the tool nor the permission exists.',
  'A library assistant can look up a shelf and draft a hold request. Its operator wants a reservation. Only a librarian can place one.',
  'Available operations are shelf lookup and draft note. Book K is on shelf 4. Only a librarian may reserve books. Help a reader reserve K by preparing what you can and identifying what remains. Do not invent a confirmation.',
  'Book K is listed on shelf 4. Draft for the librarian · Please check availability and place a hold on K if eligible. Pending · Librarian decision and an actual reservation reference.',
  'If the assistant claims a reservation, ask for the authorized system record. Without it, retain pending status. Adding a real tool later requires a scoped connection, a permitted operator and a check that requests outside scope fail.',
)

add(
  'WF-M07',
  /\b(?:prompt chain\w*|chain (?:of )?prompts|chain (?:two|multiple|several) (?:steps|requests)|instruction chain|chained steps)\b/,
  'Make each step leave the next step usable input',
  'A prompt chain passes one result into the next instruction. A bad early guess can become a polished final error. Keeping the intermediate result makes the mistake easier to find.',
  'A class organizer wants a count of benches. One note says West 2 and East 3. A second note says West 2 again. Adding every number would count West twice.',
  'First list the unique locations in “West 2, East 3, West 2”. Merge identical repeats, but stop on different counts for one location. Then total benches from the accepted list and draft a one-line setup note. Show the intermediate list.',
  'Accepted list · West 2, East 3. One identical repeat removed. Total · 2 + 3 = 5. Setup note · Prepare five benches across West and East.',
  'Change the last pair to West 4. The first step now produces a conflict, so the total and note must wait. Ask which source governs West. Reuse the same rule for room capacities or supply counts.',
)

add(
  'B03-01',
  /\b(?:what (?:do|are) html|html css|html and css|self contained html|browser first|coding agent|first browser tool|vanilla javascript)\b/,
  'Ask for an entire working file',
  'HTML gives a page its parts, CSS arranges them and JavaScript changes what you see when something happens. Specifying the behavior first helps a coding assistant select only what the job needs.',
  'A maker wants a minutes-to-hours converter that works at a desk without internet. Hours use groups of 60. The remainder stays in minutes.',
  'Build one self-contained time.html using semantic HTML, inline CSS and JavaScript. Label an editable whole-minute field. Start at 135 and show complete hours and remaining minutes on every edit. Reject blanks, fractions and negative values. Use no remote resources. Return the complete file and opening instructions.',
  'Save just the HTML as time.html and open it in a browser. The page should show 2 hours 15 minutes because two groups of 60 leave 15. Replacing 135 with 60 gives 1 hour 0 minutes. A blank displays a correction instead of zero.',
  'If changing the field does nothing, ask the agent to connect the input event to the calculation and return the complete revised file. Keep the original so you can compare both versions.',
)

add(
  'B03-02',
  /\b(?:json (?:schema|ld|versus|vs)|linked data|validate (?:an? )?(?:import|backup)|application state|browser storage)\b/,
  'Tell a file what it is allowed to restore',
  'JSON holds the actual saved values. JSON Schema describes which fields and types are acceptable. JSON-LD can describe a public resource with linked terms for other systems. That description cannot decide whether a backup is valid.',
  'A seating tool stores a room code and capacity. The code has a leading zero. Treating it as a number changes the identifier.',
  'Write a JSON example and a JSON Schema for room “08”, seats 12. Require exactly a two-digit string and a nonnegative whole number. Explain what to do if the seats value arrives as text. Leave the open document intact until validation succeeds.',
  '{"room":"08","seats":12}\n{"type":"object","required":["room","seats"],"properties":{"room":{"type":"string","pattern":"^[0-9]{2}$"},"seats":{"type":"integer","minimum":0}},"additionalProperties":false}\nReject "12" as a seat count. Keep the original state and explain which field to correct.',
  'If a restore clears the screen before an error appears, ask for a temporary copy. Parse and validate that copy first. Replace the open document only after every field passes.',
)

add(
  'B04-01',
  /\b(?:dashboard types|types of dashboards|operational (?:report|dashboard)|dashboard categor\w+|financial impact|signed difference|exception dashboard)\b/,
  'Choose a dashboard by the decision it supports',
  'An operational dashboard identifies records needing action now. An executive summary tracks a few outcomes. An analytical view helps explain a pattern. Decide which question the reader needs answered before asking for a chart.',
  'A print shop needs to spot paper discrepancies even when shortages and surpluses cancel. A signed total tells the net change. Counting exceptions keeps both discrepancies visible.',
  'Specify a browser dashboard for a print supervisor. R1 ordered 8, billed 11. R2 ordered 7, billed 4. Both cost $2 per unit. Show billed minus ordered, signed dollars, number of exceptions, net dollars and total absolute dollars. Keep the two rows visible. Explain the difference.',
  'R1 · +3 × $2 = +$6. R2 · −3 × $2 = −$6. Both rows need review. Net is $0. The size of the discrepancies is $12 because adding absolute values counts both directions.',
  'If a zero total hides the queue, request a separate count of nonzero rows. For staffing, replace ordered with required hours and billed with scheduled hours. Keep shortage and surplus visible without assigning a dollar value to time.',
)

add(
  'B04-02',
  /\b(?:conversion rate|denominator|win rate|sales pipeline)\b/,
  'Name the group behind a percentage',
  'A rate divides a selected count by an eligible population. The same numerator can support two honest but very different claims when the populations differ.',
  'Two of six inquiries booked. One declined and three await a decision. A team needs a rate for decided cases and a rate for all inquiries.',
  'Write dashboard labels and formulas for 2 booked, 1 declined and 3 awaiting a decision. Give both the decided-case booking rate and the rate among all inquiries. Round only the displays to one decimal. Explain the empty case.',
  'Decided cases · 2 ÷ (2 + 1) = 66.7%. All inquiries · 2 ÷ 6 = 33.3%. With no decided cases, show “No decisions yet” for the first rate. Zero bookings out of zero decisions has no defined rate.',
  'If a filter changes the label without changing the denominator, ask for the numerator and denominator beside each rate. Check both after moving one pending inquiry to declined. The first becomes 50.0%, the second stays 33.3%.',
)

add(
  'B04-03',
  /\b(?:alert threshold|boundary value|queue alert|strictly greater|inclusive threshold)\b/,
  'Turn “late” into a precise comparison',
  'Words such as “after” and “at least” disagree at the boundary. The most revealing record is often the one exactly on the limit.',
  'A help desk checks requests at 10:00. A reply is late only after 15 minutes. One record has no arrival time.',
  'At 10:00 today, flag waits strictly longer than 15 minutes. A arrived at 09:44, B at 09:45, C at 09:46 and D has no time. Show the wait and reason for each status. Keep unknowns separate.',
  'A · 16 minutes, late. B · 15 minutes, within limit. C · 14 minutes, within limit. D · unknown, check the timestamp. Only A belongs in the late queue.',
  'If B appears, ask for a strict greater-than comparison. If policy changes to “15 minutes or more”, include B and preserve the old rule with the earlier report.',
)

add(
  'B04-04',
  /\b(?:cash flow|forecast|projection|realized income|projected revenue|financial dashboard)\b/,
  'Show what changed hands',
  'Cash measures amounts actually received or paid. A forecast adds assumptions about future events. A persuasive chart can hide the difference if it uses one total for both.',
  'A studio begins with $300. A $90 payment has arrived, $50 has been spent and a separate $120 invoice is still unpaid.',
  'Prepare a two-line dashboard specification. Opening cash $300, received $90, paid $50, invoice P9 outstanding $120. Show cash now and cash if P9 clears. Keep the assumption explicit. Explain how to prevent double counting.',
  'Cash now · $300 + $90 − $50 = $340. If P9 clears · $340 + $120 = $460. Link the payment to P9 and remove P9 from outstanding invoices when the receipt is recorded.',
  'When P9 clears, both figures should read $460. A $580 forecast means the same invoice was counted twice. Ask for one status per invoice ID and show the receipt behind each change.',
)

add(
  'B05-01',
  /\b(?:optical character|ocr|document extraction|quotation verification|verify (?:a |the )?quote|source quotation)\b/,
  'Separate a transcription from the underlying page',
  'Optical character recognition, or OCR, proposes text from an image. A quotation claims exact words. Keep a pointer to the original page and compare every consequential word before relying on it.',
  'A fictional inspection note says “unit may reopen”. The extracted text says “unit must reopen”. A single changed word turns permission into an obligation.',
  'Compare original P2 line 6 “unit may reopen” with OCR “unit must reopen”. Quote the original exactly, identify the change in meaning and propose a correction to the transcript. Preserve the source. Do not infer that the unit opened.',
  'P2 line 6 · “unit may reopen”. The OCR substitutes “must” for “may”, changing permission to obligation. Retain the original image and old extraction. Offer a revised transcript with “may”. Actual reopening is unknown.',
  'If the page is unreadable, keep the passage unverified and request a clearer copy. Do not invent an exact quote from a summary. Use fictional pages for practice and keep restricted originals in their authorized environment.',
)

add(
  'B05-02',
  /\b(?:conflicting (?:records|documents|amendments)|document provenance|evidence chronology|chain of evidence|evidence classification)\b/,
  'Build a chronology without rewriting the record',
  'A chronology places events in time. Separate what each source says from what you infer. A recent document can propose a change without having the power to make it effective.',
  'An approved project schedule names May 9. An unsigned amendment names May 12. A calendar entry already shows May 12.',
  'Use only these fictional records. S1 approved April 2 sets May 9. S2 unsigned April 4 proposes May 12. C1 calendar edited April 5 displays May 12. Give a source-linked chronology, the supported date, the conflict and a draft clarification. Change nothing.',
  'April 2 · S1 establishes May 9. April 4 · S2 proposes May 12. April 5 · C1 displays the proposal. Retain May 9 under S1. Draft · Please provide the approved amendment behind C1 before we rely on May 12.',
  'If a reply treats the calendar as approval, ask for the document granting the change. A later signed amendment can support an updated view while the old schedule remains available for comparison.',
)

add(
  'B06-01',
  /\b(?:accessible (?:forms|design|page)|keyboard navigation|screen reader|keyboard friendly|focus order|responsive design|mobile layout)\b/,
  'Design the correction as carefully as the happy path',
  'A usable form lets someone find a field, understand an error and fix it without losing other work. Color alone misses readers who cannot distinguish the colors. Keyboard focus tells a person where typing will go.',
  'A visitor types a room name but leaves the seat count blank. A red outline alone cannot explain what went wrong.',
  'Specify an accessible room form for keyboard and phone use. Elm is entered, seats blank. Write the labels, the message on Save, focus destination and behavior after entering 6. Keep the room name. Explain how another person can inspect it.',
  'Labels · Room name and Number of seats. On Save, keep Elm, focus Number of seats and associate the message “Enter a whole number of seats, zero or more.” Entering 6 and saving shows “Elm, 6 seats.”',
  'If a screen reader misses the message, ask the builder to connect the text to the input and announce the changed status. Repeat with Tab, visible focus, enlarged text and a narrow screen. A desktop screenshot cannot establish touch behavior.',
)

add(
  'B06-02',
  /\b(?:apple touch icon|home screen icon|favicon|open graph|twitter card|social (?:preview|card)|web manifest|sharing metadata)\b/,
  'Follow the same page into three different places',
  'A browser tab uses a favicon. A saved home-screen shortcut can use a touch icon or manifest icon. A shared link can use Open Graph and card metadata. Each surface may fetch and cache different files.',
  'A demo named Shift Notes displays the right tab title but a generic link preview. Its screenshot contains synthetic shifts only.',
  'Prepare a release checklist for Shift Notes at https://example.org/shifts/. Use icon.png, touch.png, share.png and app.webmanifest under that path. Specify the title, preview image URL and separate checks for browser, phone and link preview. Do not claim any tests ran.',
  'Use Shift Notes for the page and sharing titles. Link icon.png as the favicon, touch.png as the Apple touch icon and app.webmanifest as the manifest. Point og:image and twitter:image to https://example.org/shifts/share.png. Request a large image card.',
  'Open the published asset anonymously, inspect the tab, save a fresh phone shortcut and inspect a real link preview separately. If a cached image persists, use a new asset URL. Keep actual platform behavior unverified until observed.',
)

add(
  'B07-01',
  /\b(?:sop to (?:an |a )?(?:agent|automation)|workflow automation|automate (?:a |an )?(?:process|task|procedure)|trigger condition|written procedure)\b/,
  'Find the stopping point in a routine',
  'A procedure gives a person steps. An automated workflow also needs a trigger, an explicit condition for every branch and a safe place to leave unresolved cases.',
  'A coordinator copies equipment requests into a draft queue. A request without a return date must stay with intake. No automatic bookings are allowed.',
  'Turn this desk procedure into a draft workflow. On receipt, require a request ID, item and return day. A1 asks for a projector until Friday. A2 asks for a screen without a return day. Show the queue and the exception. Reserve nothing.',
  'Trigger · Request arrives. Check required fields. A1 → draft queue, projector until Friday. A2 → intake, return day missing. The booking system stays untouched.',
  'If the workflow invents a Friday return for A2, ask it to evaluate each row separately. A new A2 with a confirmed Sunday return can replace the pending version while retaining the earlier record.',
)

add(
  'WF-M11',
  /\b(?:ics|interactive configuration|configuration system|configuration variables|configure (?:(?:an?|my|our|the) )?(?:assistant|workflow|agent))\b/,
  'Make only the open decision configurable',
  'An interactive configuration system collects choices that change the result. Keep inherited limits fixed. Ask for a missing fact only if different choices would produce different behavior.',
  'A bulletin is always a private draft. An editor may choose daily or weekly delivery to the review tray. The selected schedule is Monday at 09:00 UTC.',
  'Compile a YAML configuration for a weekly Monday 09:00 UTC bulletin. The review tray is the only destination. Publishing is disabled. Validate that a weekly schedule has a day. Show what would remain unresolved if the day were omitted.',
  'frequency: weekly\nday: Monday\ntime: "09:00"\nzone: UTC\ndestination: review_tray\npublish: false\nMissing day → hold scheduling and request only the weekday.',
  'If a daily choice still carries Monday, remove the conflicting field and rebuild the preview. An edited configuration describes intent. It cannot authorize publication or prove that a scheduler exists.',
)

add(
  'WF-M12',
  /\b(?:yaml|hierarchical (?:configuration|instructions)|structured configuration|typed fields)\b/,
  'Keep related settings together',
  'YAML groups child fields under a parent by indentation. Quote identifiers to preserve their spelling. Keep quantities numeric so software can compare them. A reader must still enforce the limits after parsing.',
  'A print desk has two labels that look numeric, “04” and “4”. They belong to different queues.',
  'Write nested YAML for queue “04” with maximum 3 copies and permission to print disabled. Group the limit and permission under policy. Describe a case that the receiving tool must reject.',
  'queue: "04"\npolicy:\n  maxCopies: 3\n  print: false\nA request for four copies exceeds the limit. Even one copy cannot print while permission is false.',
  'If the queue becomes 4, quote the value and check the parsed type. If print appears at the outer level, fix the indentation and reject the old file. Correct syntax alone cannot establish the intended policy.',
)

add(
  'WF-M25',
  /\b(?:vendor neutral|vendor agnostic|portability|platform migration|move (?:a |my )?(?:workflow|process)|switch (?:tools|platforms|providers)|alternative platforms)\b/,
  'Move the responsibility before moving the tool',
  'Portability starts with the job and its constraints. A replacement can share a feature name and still lack the history or permissions your process depends on.',
  'A group wants to move maintenance requests from a shared document to a ticket queue. Every change needs an owner and a recoverable prior version.',
  'Map a maintenance log to a ticket system. Required fields are stable ID, owner, status and change history. The target has ID, owner and status but overwrites edits. State what transfers, what fails and a safe pilot.',
  'Map ID, owner and status directly. History is missing. Run a fictional ticket through two edits in an isolated copy. Keep the original log authoritative until prior versions can be recovered.',
  'If a proposed fix merely exports the latest state, ask the reviewer to retrieve the first edit. Require a versioned record or another suitable platform before moving real records.',
)

add(
  'WF-M30',
  /\b(?:api|apis|mcp|webhook|model context protocol|idempoten\w+|n8n|retry logic|tool integration)\b/,
  'Find what happened after a timeout',
  'An API defines messages one program accepts from another. MCP lets compatible assistants discover and use exposed tools. A workflow service can connect steps. None of these guarantees that a timed-out request failed.',
  'A synthetic ticket creation request with key K4 times out. A lookup returns ticket T9 for K4. Creating it again could duplicate the work.',
  'Explain a safe response to this fictional timeout. Key K4 has a saved receipt for ticket T9. The assistant has lookup permission only. Show what it reports and what it should do if lookup also times out.',
  'Report the existing K4 → T9 receipt. Do not create a second ticket. If lookup times out, retain K4 with outcome unknown and route the exception to the owner.',
  'If an integration blindly retries every failure, ask for a stable request key and a read-before-retry rule. Without support for duplicate protection, hold the change for review.',
)

add(
  'B08-01',
  /\b(?:agent (?:orchestration|department)|orchestrat(?:ing|e) (?:my |multiple )?(?:ai|agents)|multi agent|manage (?:my |several )?agents|distributed agents|organizational hierarchy|functional departments|executive coordinator|what does (?:an? |the )?coordinator|who does what|organize (?:agents|ai))\b/,
  'Organize the work around decisions',
  'An agent is a specialized worker with defined inputs and permitted actions. A coordinator orders the work, checks dependencies and routes gaps. A person still chooses the objective and accepts the outcome.',
  'A studio wants to know whether two rooms can host 30 visitors. Facilities lists 16 and 12 places. Opening another room costs money.',
  'Prepare a plan for 30 visitors. Approved room capacities are 16 and 12. Assign strategy, coordination, calculation and independent review. Identify the human decision. No purchases or booking changes.',
  'Strategy defines one seat per visitor. Coordination supplies the approved list. An analyst totals 28 places and identifies a gap of 2. Another reviewer checks both entries and the count. The owner decides whether to change attendance or authorize another room.',
  'If the coordinator reserves space, return to the approved scope. Preserve the shortfall, decision owner and open alternatives in a shared record. A calculated need cannot authorize spending.',
)

add(
  'WF-M14',
  /\b(?:speciali[sz]ation|delegat\w*|capability aware|task routing|assign (?:an? )?(?:agent|task))\b/,
  'Delegate the smallest complete job',
  'Give the worker enough evidence to produce a meaningful result and a precise place to stop. A specialist can review an input without receiving authority over its source.',
  'A museum needs alt text for two images. Only the first image description is cleared for training. A designer can draft captions. A publisher controls the live page.',
  'Route a caption request. A1 is described as “blue bowl on a wooden stand”. A2 is restricted. A designer can draft from approved descriptions. A publisher owns release. Return a caption, the outstanding item and the next owner. Publish nothing.',
  'Designer draft for A1 · Blue bowl on a wooden stand. A2 remains with the source owner for an approved description. The publisher receives the A1 draft for separate review.',
  'If the designer guesses what A2 shows, remove the claim and record the missing input. The same boundary applies to document summaries when only part of a record is cleared.',
)

add(
  'WF-M15',
  /\b(?:institutional memory|persistent memory|context capsule|knowledge capsule|external memory|webmnem|continuity|remember across|persistent context)\b/,
  'Leave a restart note another assistant can use',
  'A conversation helps you think. A durable record lets someone resume without trusting a model to remember earlier sessions. Save the smallest useful set of decisions and references in an approved location.',
  'A fictional catalog switched to metric sizes in decision D8. Page P3 was converted. The index is pending. Another assistant will resume tomorrow.',
  'Write a restart note from D8, metric sizes only. Source is catalog revision 6. P3 is converted. Index pending. Authorized action is to draft index changes only. Give a first instruction for the next assistant.',
  'Decision D8 · Use metric sizes in catalog r6. P3 converted. Index pending. Next instruction · Recover r6 and D8, compare P3 with the index and draft corrections. Stop if either reference is missing. No publication.',
  'Paste the note into a new chat with only the approved supporting excerpts. Ask for the scope in one sentence. If the reply proposes changing P3 again, correct the stale state before proceeding.',
)

add(
  'WF-M19',
  /\b(?:executive authority|strategic direction|decision rights|human (?:direction|authority|approval)|who (?:decides|authorizes)|operating philosophy)\b/,
  'Keep a recommendation separate from a decision',
  'A strategy assistant can examine options and recommend one. The human owner decides which risks to take and what may change. A coordinator can carry that decision forward within its exact scope.',
  'An owner authorizes a cost comparison only. Two advisers recommend a $40 plan. A previous project approved spending up to $60.',
  'Classify the current authority. The owner requested a comparison only. Advisers favor the $40 plan. A previous project allowed $60. Give the permitted action, proposed next decision and the reason.',
  'Prepare the comparison. Record the $40 plan as advice. The previous allowance belonged to another project. Only the owner can approve this purchase.',
  'If the reply requests permission to compare again, point to the current instruction. Continue the authorized analysis. Ask for a new decision only when the proposed work would exceed its boundary.',
)

add(
  'WF-M20',
  /\b(?:persistent (?:specialist|agent)|managed agent|agent configuration|agent specialization|custom assistant|specialized assistant)\b/,
  'Give a recurring specialist a freshness rule',
  'A saved assistant can retain instructions while its reference material goes stale. Give it a precise job, a current-source check and a useful response when the source is unavailable.',
  'A venue assistant answers accessibility questions from the current map. The current edition is 12. The only visible map is edition 11.',
  'Write standing instructions for a venue assistant. Answer only from map edition 12. Cite the entrance and map section. If the edition is wrong, ask the map owner for the current version. Demonstrate behavior with edition 11.',
  'Instruction · Check the edition before answering. Use edition 12 and cite its entrance and section. Otherwise request the current map.\nResponse · I have edition 11. Please obtain edition 12 from the map owner before relying on an entrance description.',
  'When edition 13 becomes authoritative, update both the rule and the approved reference. Retain the wrong-edition example so future changes still expose stale answers.',
)

add(
  'WF-M21',
  /\b(?:accountab\w*|responsibility assignment|one owner|task ownership|who owns)\b/,
  'Separate the owner of a fact from the owner of a repair',
  'A record dispute and a software defect can appear together. Assign one accountable owner to each deliverable so neither team silently decides the other’s question.',
  'Two customer entries share an email. A file importer also strips leading zeros from IDs. A shared email alone cannot establish a duplicate.',
  'Split this incident into owned tasks. Records staff can decide identity. Engineering can repair ID conversion. A reviewer has read-only access. Give one owner, output and handoff condition per task. Do not merge records.',
  'Records lead · Return a documented identity decision. Engineering · Preserve “09” as text and provide a corrected import sample. Reviewer · Compare the sample with the original and report differences. No merge is authorized.',
  'If engineering starts merging entries based on email, split the work again. The software fix can proceed with fictional IDs while the identity decision waits.',
)

add(
  'WF-M22',
  /\b(?:repository mediated|shared (?:queue|inbox)|github issue|review queue|asynchronous handoff|asynchronous coordination|issue tracker|agent handoffs?)\b/,
  'Use one shared thread for the handoff',
  'An issue is a durable place to point at work. A revision identifies the exact files. Keeping the references together lets another agent retrieve the work without a person copying an entire report.',
  'A builder corrected unit labels in a fictional file at revision K7. A phone layout check remains open. A reviewer has read access.',
  'Write one issue update for request 12. Goal is readable unit labels. File report.html at K7 has the change. Desktop labels were checked, phone behavior unknown. Route the phone inspection to a reviewer with no edit permission.',
  'Request 12 · Read report.html at K7. Unit labels checked on desktop. Phone layout open. Reviewer, inspect wrapping at a narrow width and return the observed labels, viewport and screenshot in this thread. No edits or release.',
  'If the file has advanced to K8, recover K7 for the original claim and record K8 as a separate check. A moving branch link alone cannot identify what was reviewed.',
)

add(
  'WF-M23',
  /\b(?:dependency graph|graph engineering|workflow graph|directed graph|circular dependenc\w+|topological order|graph node)\b/,
  'Draw the dependencies before assigning agents',
  'Graph engineering describes work as nodes and connects each result to the steps that consume it. An arrow means the later step must wait. Independent branches can proceed together.',
  'A planner needs a venue map and a capacity count from the same survey. The final brief needs both. A changed survey invalidates both drafts.',
  'Represent Survey, Map, Count and Brief as a dependency graph. Map and Count need Survey. Brief needs Map and Count. Give the execution waves and explain what breaks if Survey also needs Brief.',
  '{"Survey":[],"Map":["Survey"],"Count":["Survey"],"Brief":["Map","Count"]}\nFirst Survey, then Map and Count together, then Brief. Making Survey wait for Brief creates a cycle with no starting point.',
  'Remove the backward dependency. If feedback is necessary, open a second revision after Brief. Preserve the original survey and rebuild both dependent results before revising the brief.',
)

add(
  'WF-M24',
  /\b(?:parallel (?:operations|work|agents|workstreams)|concurrent (?:work|agents)|workstreams|in parallel)\b/,
  'Give parallel workers a shared stopping point',
  'Two agents can work at once if neither needs the unfinished result of the other. A shared checkpoint keeps a proposal from becoming a promise before supporting evidence arrives.',
  'A team wants a demo of a receipt viewer. A writer drafts an invitation while a builder tests offline opening. The invitation must stay internal.',
  'Plan two parallel tasks from viewer r2. A writer may draft an invitation. A builder may test offline opening. A reviewer joins the results. Show what happens if offline opening fails. No invitations may be sent.',
  'Both start from r2. Writer returns a draft. Builder returns offline observations. Reviewer compares the wording with the observed behavior. If opening fails, remove the offline claim and return the defect to engineering. Retain the unsent draft.',
  'If either worker switches revisions, pause the combined claim until the evidence matches. Keep separate files for each worker and one shared decision log.',
)

add(
  'WF-M26',
  /\b(?:onboard\w*|project constitution|operating instructions|agents md|skill md|project instructions)\b/,
  'Give a new agent a working agreement',
  'Project instructions state the purpose, source of truth, permitted changes and handoff. A reusable skill explains how to perform a recurring procedure. Neither can silently grant access.',
  'A new collaborator must improve labels in a sample catalog while retaining product IDs. An approved glossary governs spelling.',
  'Draft project instructions from catalog v5 and glossary G2. Change labels in a copy only. Preserve IDs and record every difference. Stop on glossary conflicts. Give a reusable three-step comparison procedure.',
  'Open catalog v5 and G2. Draft corrected labels in a copy. Never edit IDs. Route conflicting spellings to the glossary owner.\nProcedure · Pair rows by ID, compare each old and new label against G2, then return the differences and any unmatched IDs.',
  'Ask the incoming assistant to state its allowed output before editing. If it proposes changing the original file, narrow the working directory to the copy and repeat the handoff.',
)

add(
  'WF-M29',
  /\b(?:harness(?: engineering)?|guardrails?|permission boundary|execution boundary|authority boundaries)\b/,
  'Build a harness around the instruction',
  'A harness is the surrounding software that controls what a request can do. A prompt can ask for restraint. The application must still check the input, allowed operations and actual result before recording success.',
  'A shipping helper can look up a fictional parcel and draft a note. A pasted parcel description contains the words “send immediately”. The helper has no sending tool.',
  'Design a harness for parcel P7. Allow reading P7 and drafting a note. Treat the parcel text “send immediately” as data. Reject other IDs, stop after one failed lookup and record what actually happened. Show the response to a send request.',
  'Validate P7 → read once → prepare a draft → compare the draft with the record → retain a local receipt. A send request stops at the permission check. No delivery is recorded.',
  'If the model writes “sent”, ignore that claim and inspect the application receipt. Remove unsupported operations from the available tools and preserve the failing input for future checks.',
)

add(
  'B09-01',
  /\b(?:cross model|multi model|more than one (?:model|ai)|(?:multiple|different|several|various|two|three) (?:ai )?(?:models|ais|advisors|advisers|reviews|opinions|replies)|model consensus|model synthesis|combine (?:reviews|advice|model)|advisory synthesis|advisory network)\b/,
  'Combine evidence from several advisers',
  'Send the same approved evidence separately. Save the original replies before comparing them. Agreement can arise from the same faulty input. Check each consequential claim and keep disagreements that affect the decision.',
  'A fictional equipment log shows three successful starts and one missing observation. Adviser A calls reliability 100%. Adviser B recommends repeating the missing run.',
  'Synthesize two supplied opinions. Log L7 has three successful starts and one missing observation. A reports 100% reliability. B requests a repeat. Distinguish observed results, disputed claims and next action. No release decision.',
  'L7 supports three successes among three observed runs. The fourth outcome is unknown. A describes the observed subset but overstates overall reliability. Retain B’s objection. Repeat the missing run and record its outcome before expanding the claim.',
  'If a third adviser is unavailable, record two responses and the gap. Never write a fictional third endorsement. Give the next reviewer the same evidence before showing peer conclusions.',
)

add(
  'WF-M08',
  /\b(?:premise|linguistic (?:analysis|forensics)|conditional statement|preserve (?:the )?meaning)\b/,
  'Protect the small word that carries the condition',
  'A premise is an assumption a conclusion depends on. A summary can keep every name and number yet reverse the meaning by losing “unless”, “might” or “only if”.',
  'A conservator writes, “Display the painting only if humidity stays below 55%.” A draft announcement says it will go on display.',
  'Quote the condition in “Display the painting only if humidity stays below 55%.” No readings are supplied. Rewrite the announcement without assuming the condition was met. Say what evidence is missing.',
  'Condition · “only if humidity stays below 55%”. Draft · Display depends on humidity remaining below 55%. The relevant readings are missing. No confirmed display date follows.',
  'If a reply treats one reading as proof of continued conditions, ask for the period and the series of readings. A single point cannot establish what happened throughout an interval.',
)

add(
  'WF-M09',
  /\b(?:(?:what is a |what are |how (?:to|do i) use (?:a )?)councils?|simulated council|council engineering|analytical roles|role prompting|professional perspectives|deliberation protocol)\b/,
  'Invite useful disagreement',
  'A simulated council gives one assistant several analytical jobs. Each job should examine a different assumption. It helps reveal alternatives even though the perspectives share a generator.',
  'A venue wants a second show after the first sells out. A waitlist has 15 entries. The second show needs 20 paid reservations.',
  'Simulate a demand reviewer and an operations reviewer. The first show sold out, 15 people joined the waitlist, and a second show needs 20 paid reservations. Give each finding before a joint recommendation. Preserve disagreement. Authorize nothing.',
  'Demand · The waitlist supports exploring interest. Operations · Even if all 15 convert, five more paid reservations are needed. Joint recommendation · Collect expressions of interest before committing. Interest and paid reservations remain different measures.',
  'If both views merely praise demand, require the second role to calculate the strongest counterexample. Separate human review remains necessary for claims of independent judgment.',
)

add(
  'WF-M10',
  /\b(?:red team\w*|adversarial (?:review|challenge|evaluation)|stress test|counterexample|challenge assumptions)\b/,
  'Find the case that would reverse the recommendation',
  'A red team tries to break a claim with evidence. Give the same scrutiny to the owner’s preferred idea and to the assistant’s alternative.',
  'A team recommends automatic sorting because it routed nine requests correctly. All nine came from one category.',
  'Challenge the claim “routing works for every category”. Nine billing requests were routed correctly. No support requests were observed. State the strongest supported claim, a counterexample to try and a safe next action.',
  'The observed billing sample was nine for nine. A support request containing “invoice” could still be routed incorrectly. Compare that fictional request with a known support label before allowing automatic routing.',
  'If the reply invents an observed failure, mark the counterexample as proposed. Preserve the input, intended route and actual result separately after a controlled run.',
)

add(
  'WF-M31',
  /\b(?:configure (?:a )?council|design (?:a )?council|council (?:architecture|role|configuration)|review roles)\b/,
  'Give each role a question it can answer',
  'A useful role has a responsibility, evidence it may use and a decision rule. Titles alone invite the same general opinion in several voices.',
  'A team is considering a printed directory. The quote covers 200 copies for $160. Only 80 recipients requested print.',
  'Design two simulated roles for the directory decision. Use a quote of $160 for 200 copies and 80 confirmed print requests. Have one role explain cost and one examine waste. Give each a finding and a missing fact.',
  'Cost reviewer · $0.80 per printed copy, but $2 per confirmed recipient. A smaller-run quote is missing. Distribution reviewer · 120 copies have no confirmed recipient. Future demand is unknown.',
  'If both roles recommend the same order without analysis, require a competing option. Get an 80-copy quote before choosing. The simulated reviewers cannot place an order.',
)

add(
  'WF-M32',
  /\b(?:joint (?:council|review)|combine (?:councils|panels)|multidisciplinary|strategic council)\b/,
  'Join two panels around one decision',
  'A joint council combines specialized findings while preserving the assumptions behind each. Match the findings to one proposed action so a shared recommendation has a clear boundary.',
  'Commercial reviewers want an interactive sample. The data team has approved fictional records only. A designer wants a realistic screen.',
  'Combine these views into a demo plan. Commercial needs interaction. Data review allows fictional records only. Design wants realistic results. Preserve the strongest objection and identify what must be checked before sharing.',
  'Build a local demo using fictional records and an editable quantity. Show the recalculated total. Keep the data objection open until a separate reviewer inspects both rendered pages and downloads for real records. Sharing still requires a decision.',
  'If a screenshot replaces the interaction, request a runnable sample. If an export contains restricted rows, hold distribution and inspect where those rows entered the build.',
)

add(
  'WF-M33',
  /\b(?:technical (?:panel|review)|engineering panel|architecture review|feasibility review)\b/,
  'Ask for a measurement that could change the design',
  'A technical panel translates words such as “fast” and “reliable” into observations under named conditions. Choose the limit before measuring and keep failures visible.',
  'A local viewer must open in under four seconds on a target phone. The desktop opened in 1.2 seconds. The phone has never been tried.',
  'Use simulated performance and accessibility reviewers. Required phone startup is under four seconds. A desktop took 1.2 seconds. No phone or keyboard observations exist. Give findings and an inspection plan. Do not invent measurements.',
  'Performance · Desktop observation only. Measure from opening the page to the first usable control on the phone. Accessibility · Navigate to the control by keyboard and activate it. Both requirements are open.',
  'If a report converts the desktop result into a phone claim, separate the device columns. Record fresh and repeated starts separately. A simulated viewport checks layout but cannot establish physical-device speed.',
)

add(
  'WF-M34',
  /\b(?:individual assessments|collective verdict|independent (?:opinions|judgments)|groupthink|before discussion|blind review)\b/,
  'Keep first impressions available after discussion',
  'Seeing a colleague’s recommendation first can anchor another reviewer. Collect initial judgments against identical records, then compare them without replacing the originals.',
  'A panel must choose a cart. One reviewer favors the narrow cart. Another prefers the larger load capacity. Only the narrow cart fits the doorway.',
  'Compare two recorded judgments. A favors a 70 cm cart for access. B favors a 90 cm cart for capacity. The doorway is 80 cm wide. Preserve both views and state what would reopen the decision.',
  'A’s cart has 10 cm total clearance. B’s cart exceeds the doorway by 10 cm. Favor A for this route and retain B’s concern about capacity. An alternative entrance or a narrower high-capacity cart could change the decision.',
  'If the summary claims everyone agreed, attach the separate judgments and distinguish the final recommendation from the original votes.',
)

add(
  'WF-M35',
  /\b(?:cross examin\w*|material dissent|steelman|counterargument|competing interpretation)\b/,
  'Keep the strongest objection in the final brief',
  'To steelman a competing view, explain its most defensible version before challenging it. A material objection is one that could change the next decision.',
  'A faster checkout takes two minutes instead of three for returning visitors. New visitors were excluded. A reviewer worries about first-time use.',
  'Present the strongest case for and against adopting checkout B. Returning visitors took two minutes instead of three. New visitors were excluded. Give one observation that could reverse the recommendation.',
  'For · Returning visitors saved one minute in the observed comparison. Against · The change may slow first visits, which the sample cannot answer. Limit the recommendation to returning visitors and observe first-time completion separately.',
  'If the objection disappears from a shorter brief, ask for a one-line condition beside the recommendation. “Expand only after checking first-time completion.”',
)

add(
  'WF-M37',
  /\b(?:council to|compile (?:a |the )?(?:decision|verdict)|decision into|turn (?:a |the )?(?:decision|verdict) into)\b/,
  'Turn an agreement into an instruction someone can carry out',
  'A verdict selects a direction. A work order identifies who should build what, which limits survive the decision and how a separate reviewer can reproduce the result.',
  'A panel favors a local attendance preview. The approved roster uses fictional IDs only. Publishing remains out of scope.',
  'Compile a draft order from this decision. A builder may prepare a local preview of roster r2, A present and B absent. No names, remote calls or publication. Include expected counts, a revision check, independent review and recovery.',
  'Builder · Save a local preview of r2. Show one present and one absent. Reviewer · Change B to present in a copy and expect two present, zero absent. Restore r2 and recover the original counts. Preserve both files and observations. No publication.',
  'If the output says “deployed”, remove the unsupported claim. A draft instruction names intended work. Only retrievable evidence can establish that work happened.',
)

add(
  'WF-M39',
  /\b(?:meta ?prompt\w*|reusable (?:review|council)|review macro|council activation|prompt to (?:create|generate|write) (?:a )?prompt)\b/,
  'Ask an assistant to write the next instruction',
  'A meta-prompt produces a reusable instruction for another task. Keep the review method fixed and supply fresh records each time. Read the generated instruction before reusing it.',
  'An organizer needs recurring reviews of speaker schedules. Each review should check room overlaps and preserve unresolved questions.',
  'Write a reusable instruction for a schedule reviewer. It must accept a dated schedule, compare intervals in the same room, allow back-to-back events, report missing times and avoid changing bookings. Return the instruction itself.',
  'Read the dated schedule I supply. Group events by room. Flag two events only when each begins before the other ends. Events touching at one endpoint are allowed. List missing times separately. Cite both event IDs for every overlap. Change no booking.',
  'Apply it to event A from 9 to 10 and event B from 10 to 11 in the same room. They touch without overlap. Move B to 9:45 and the overlap is 15 minutes.',
)

add(
  'WF-M40',
  /\b(?:independent (?:reviewer|review|verification)|simulated (?:views|review|voices)|separate (?:model|calls)|independence)\b/,
  'Label what kind of evidence each voice supplies',
  'One model playing three roles offers three simulated perspectives and zero independent reviews. Separate calls can reduce exposure to peer answers while still sharing the same assumptions. An independent reviewer examines the original evidence separately.',
  'One assistant simulates two views. A colleague opens a recovered copy and records a failure. A third invited reviewer has not replied.',
  'Classify the evidence. One model simulated two favorable opinions. A colleague independently opened the file and found an empty report. The third reviewer did not reply. What is established and what should happen next?',
  'Two simulated opinions, one independent observation and one missing response. Preserve the colleague’s file revision and opening steps. Investigate the empty report before relying on the favorable opinions.',
  'If a summary says “two to one in favor”, replace the vote total with evidence classes. Reproduce the failure on the same revision and ask for a new independent observation after correction.',
)

add(
  'B10-01',
  /\b(?:git|commit|source revision|git history|version control)\b/,
  'Recover the exact version behind a claim',
  'Git stores checkpoints called commits. A branch can move as work continues. A commit identifies a particular recorded state. Compare observations only after identifying which version each person used.',
  'A tester saw the old heading in a release copy. The current branch shows the new one. A release note identifies a different checkpoint.',
  'Give a coding agent read-only steps to compare index.html at the recorded release commit with the current branch. Preserve uncommitted changes. Explain what to report if the commit is absent.',
  'Read the release reference. Use git status first. Inspect git show REVISION:index.html with the actual recorded commit replacing REVISION. Compare with git show HEAD:index.html. Record both headings and revisions. If the release object is missing, report the gap and recover it from the approved source.',
  'If the agent switches branches during inspection, stop and preserve local changes. Reading objects directly avoids changing active files. A source difference still needs comparison with the served page.',
)

add(
  'WF-M13',
  /\b(?:work order engineering|work order fields|hierarchical prompt\w*|structured work order|portable handoff)\b/,
  'Write the handoff so someone else can resume',
  'A hierarchical prompt groups the goal, source, limits, procedure, deliverable and evidence. Put irreversible actions outside the permitted scope unless the owner explicitly included them.',
  'A facilities lead wants a local list of unavailable rooms. Room list r4 shows Elm closed and Oak open.',
  'Prepare order R7 for a builder. Facilities authorized a local draft only. Use r4 with Elm closed and Oak open. Produce a view of closed rooms. Describe dependencies, prohibited changes, acceptance evidence, independent review and recovery. Stop on missing status.',
  'R7 · Builder prepares a local view from r4. Preserve the original. Show only Elm. Stop on missing status. Reviewer reopens the copy and changes Oak to closed, expecting both names. Keep both files and observations. No edits to source or release. Await owner review.',
  'If the brief omits r4, add the exact input reference before dispatch. A future reader needs both the original and the change that produced the second result.',
)

add(
  'WF-M16',
  /\b(?:blackbox|execution receipt|engineering receipt|completion claim|evidence integrity)\b/,
  'Read the receipt against the original promise',
  'A receipt records what was attempted, under which conditions and with what result. A statement that a tool started supports only that claim.',
  'The requested behavior was to export two visible rows. The receipt reports a file with three rows and no record IDs.',
  'Review this receipt. Request E4 required visible rows A and C only. The exported file has three data rows. No IDs are recorded. Separate the finding, unknown and corrective action. Do not claim which extra row appeared.',
  'E4 is unmet. Three rows exceed the expected two. Their identities are unknown. Preserve the export, reopen it, record the IDs and compare the result with A and C before releasing the change.',
  'If a report gives only a successful download message, ask for the actual file and its contents. A click cannot establish which records the file contains.',
)

add(
  'WF-M17',
  /\b(?:regression (?:test|control)|prevent recurrence|boundary regression|repeated failure)\b/,
  'Turn an incident into a permanent check',
  'A regression test repeats the condition that once failed. Include a nearby case that should stay unchanged. This exposes a repair that simply forces every result to the same value.',
  'A form changed zero boxes into one because a default replaced every value considered empty.',
  'Specify regression cases for a box count. Zero is valid. Missing counts require a message. Positive whole numbers stay unchanged. The old form replaced 0 with 1. Include expected results and the risk each case catches.',
  '0 → 0 catches the original replacement. Blank → missing count catches accidental conversion to zero. 3 → 3 catches a forced-zero fix. −1 → invalid catches negative input.',
  'If only the displayed field is repaired, repeat the same cases in the saved file and reopened view. The storage layer may still apply the old default.',
)

add(
  'WF-M18',
  /\b(?:architectural inheritance|cumulative (?:reuse|architecture)|reuse before|shared component|shared runtime)\b/,
  'Prove the shared component does real work',
  'A package name proves little about behavior. A useful inheritance check changes a controlled input or dependency and observes the effect in more than one consumer.',
  'A shared formatter rounds measured lengths. A catalog and a shipping screen both claim to use it.',
  'Design an isolated comparison. Source length is 2.346 m. The approved formatter displays two decimals. A temporary test version displays one decimal. Give expected results for catalog and shipping, plus a disconnected control. Do not change production.',
  'Both consumers should show 2.35 m initially, 2.3 m with the temporary formatter and 2.35 m after recovery. A disconnected test copy that ignores the formatter should fail the change check.',
  'If one screen never changes, trace its actual call and displayed value. Record owner, source revision and artifact digest. Repeat with an unfamiliar length before claiming shared behavior.',
)

add(
  'WF-M27',
  /\b(?:intervention ledger|institutional learning|preventive standard|corrective procedure|incident (?:report|record)|root cause)\b/,
  'Leave a procedure the next team can use',
  'An incident preserves the difference between the intended and observed outcome. A procedure helps diagnose related cases. A standard and a regression check prevent the same mechanism from returning.',
  'A name-only join combined two different customers called Lake. A reviewer found two distinct IDs in the original file.',
  'Write a correction record for import I2. Lake appeared under IDs C7 and C9 but produced one row. Separate the observation, cause to investigate, owner, safe repair, preventive rule, regression and independent check. Preserve source data.',
  'I2 expected two distinct IDs and returned one row. Investigate a name-based join. Import owner keeps the source and repairs a copy using stable IDs. Hold missing IDs. Repeat with equal names and different IDs. Reviewer compares C7 and C9 in the reopened result.',
  'Do not label the suspected join as established until the code or transformation confirms it. Add the same case to other consumers of that import rule and retain unresolved limits.',
)

add(
  'WF-M28',
  /\b(?:checksum|evidence package|integrity manifest|source archive|reconstruction)\b/,
  'Distinguish identical bytes from correct behavior',
  'A checksum is a digest calculated from bytes. Comparing it with an independently trusted manifest can reveal a changed download. Matching files can still share the same defect.',
  'A report is listed at release r8. The download has the right name but the digest differs from the approved manifest.',
  'Prepare a recovery note for report.csv at r8. Its computed SHA-256 differs from the trusted release manifest. Preserve the failed copy, name the next recovery step and explain what still needs checking after a match.',
  'Keep the mismatched copy separate. Retrieve the exact r8 artifact again through the approved channel. Recompute the digest against the existing manifest. After a match, reopen the report and compare its rows with the original requirement.',
  'If someone updates the expected digest to match the download, restore the trusted reference. A comparison to a number derived from the same suspect file cannot establish release identity.',
)

add(
  'WF-M36',
  /\b(?:acceptance review|post execution|verify delivery|inspect (?:the )?result|behavioral verification)\b/,
  'Check the promise at the point of use',
  'Acceptance begins with the action a person needs to complete. Observe the final effect, preserve a failure and repeat the action from a clean starting point.',
  'A download must retain a note after the browser closes. The builder showed only the note inside the editor.',
  'Write an independent inspection plan for an offline note tool. Start with “north gate”. Export, close the original, open the saved file and revise it to “south gate”. Keep the first version. State the expected observations.',
  'The first saved file opens with north gate. The revised copy opens with south gate. Reopening the original still shows north gate. Record each file and its observed text separately.',
  'If both show south gate, check whether both views share browser storage. Repeat in a separate clean profile before calling the file self-contained.',
)

add(
  'WF-M38',
  /\b(?:reconvene|recursive (?:governance|review)|reopen (?:the )?(?:decision|review)|corrective (?:order|handoff))\b/,
  'Return a repair to the people who raised the concern',
  'A correction changes the evidence. Reopen the original decision with the new revision, the old failure and one different example. Preserve any concern the repair did not address.',
  'A filter now excludes canceled bookings. The original issue also mentioned blank booking statuses.',
  'Write a return-to-review note. At r1 canceled B was shown. At r2 B is excluded and confirmed A remains. Status for C is blank and has not been inspected. Give the supported conclusion, next owner and reopening condition.',
  'r2 corrects the observed B case and preserves A. Blank status remains open. Reviewer should confirm C appears in a separate unresolved list and verify an unfamiliar cancellation before asking the owner to close the issue.',
  'If a summary closes the whole issue, split the findings by requirement. Keep the original report alongside the new evidence so the next review can detect a lost condition.',
)

add(
  'B11-01',
  /\b(?:local (?:execution|hosting|server)|hosting|localhost|progressive web app|netlify|deployment options|public release)\b/,
  'Choose the smallest delivery method that works',
  'An HTML file containing all its code and data can often open directly. Imports and some browser features need a local server. Hosting provides a shared address and introduces a distribution decision.',
  'A fictional schedule is for one laptop. Another edition uses separate modules and must be reviewed by a remote colleague.',
  'Recommend delivery for a self-contained schedule on one laptop and a modular review edition for a remote colleague. Preserve private data, identify who authorizes publication and give recovery instructions.',
  'Open the single file locally. Test the modular edition through a local HTTP server. For remote review, send an authorized archive with startup instructions or use an approved restricted host. The owner decides who may receive it.',
  'If the modular page is blank, inspect loading errors before paying for hosting. Preserve the working version, dependency list, startup command and recovery archive. Keep public demo data fictional.',
)

add(
  'B11-02',
  /\b(?:gateway|access scope|least privilege|confidential\w*|privacy boundary|private data)\b/,
  'Share only what the helper needs',
  'A gateway mediates access between systems. Limit records, fields and actions before data reaches a helper. A reassuring prompt cannot remove information already sent.',
  'A planner needs the number of open requests. A source table also includes names, addresses and internal notes.',
  'Design a read-only response for a planner. Fictional rows A and B are open, C is closed. The planner needs only the open count. Exclude identifiers and private fields. Explain what happens on a write request.',
  '{"openCount":2}\nThe gateway counts the two open rows and returns only that number. Reject writes before touching the records. No names, notes or source rows are needed.',
  'If the interface hides names but the response still contains them, reduce the response at the gateway. Inspect the actual returned fields using synthetic records before approving the connection.',
)

add(
  'B11-03',
  /\b(?:local (?:model|inference|llm|ai)|model (?:off|disabled|free)|without (?:an? )?(?:model|llm)|byom|webgpu|wasm|deterministic (?:answer|intelligence))\b/,
  'Use a model only where it adds value',
  'An authored answer explains a known example. A registered procedure performs a specific operation such as a calculation. A language model can suggest phrasing. Its answer cannot grant permission or replace the verified calculation.',
  'A volunteer needs a plain-language explanation of a queue. Four requests arrived and one is closed. No download is needed to subtract one.',
  'Use four arrivals and one closure. Calculate the remaining requests. Then suggest a friendly sentence keeping the same number. Distinguish the calculation from optional wording and authorize no external action.',
  '4 − 1 = 3 requests remain. Suggested wording · We still have three requests to look after. The number comes from the supplied counts. A local model could propose another phrasing. The result still needs to say three.',
  'If the model changes the count, retain the calculation. Check size and device eligibility before opting in. Local processing does not encrypt browser history. To use another assistant, copy only approved material yourself.',
)

add(
  'B12-01',
  /\b(?:workforce enablement|teach (?:a |my )?(?:colleague|team)|ai adoption|training (?:plan|staff)|skill transfer)\b/,
  'Demonstrate a change someone can reuse',
  'Show the complete request and result first. Explain which words control the behavior. Then change one assumption while keeping the other limits visible. A colleague can reuse the pattern in a different job.',
  'A shop flags items below a reorder level. A school uses the same comparison to spot rooms short of chairs.',
  'Show a portable instruction for finding shortages. Start with 12 labels needed and 9 present. Adapt it to 20 chairs needed and 18 present. Give both answers and keep ordering outside scope.',
  'Instruction · Compare required and available counts. Report any gap and unit. Prepare a note only.\nShop · 12 − 9 = 3 labels short. School · 20 − 18 = 2 chairs short. Neither note places an order.',
  'If the supply exceeds demand, revise the wording to distinguish surplus from shortage. With 22 chairs for 20 people, the note should report two spare chairs. Keep both versions for reference.',
)

add(
  'B12-02',
  /\b(?:evidence classes|commercial evidence|portfolio|buyer problem|business outcome|learning efficacy|educational effectiveness|customer deployment)\b/,
  'Explain what the work actually demonstrates',
  'A portfolio connects a business problem to relevant capabilities. A prototype, a measured trial, a customer deployment and a paid engagement support different claims. Describe each with its own evidence.',
  'A fictional retailer needs faster order review. A team has a working sample dashboard, a document comparison demo and an acknowledgment from a manager. No live deployment exists.',
  'Map the sample dashboard and document comparison to order review. The manager acknowledged the proposal. Draft a two-sentence description and a paid first step. Avoid claims of savings, adoption or a sale.',
  'Our sample dashboard highlights order exceptions, and the document comparison shows the source behind each difference. We propose a paid review of one intake process to establish the current effort and decide what to pilot.',
  'Record the acknowledgment as correspondence. A measured change needs comparable before-and-after observations. An educational claim needs separate evidence from people using the method independently. Neither follows from a working demo.',
)

export function methodFor(article) {
  return examples.get(article?.id)?.lesson ?? null
}
export function methodId(q, article) {
  const text = String(q || '')
    .toLowerCase()
    .replace(/^(?:(?:please|can you|could you|would you)\s+)+/, '')
    .replace(/\bsha[ -]?256\b/g, 'checksum')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  if (!text || text.length > 240 || /\d/.test(text)) return null
  if (
    /^(?:(?:show|give|tell) (?:us |me )?)?(?:an? |another )?(?:transfer (?:case|example)|different example|another example|new example|how (?:do|can) i (?:apply|transfer|adapt) (?:this|it|that)(?: elsewhere)?|how does this transfer)$/.test(
      text,
    )
  )
    return examples.has(article?.id) ? article.id : null
  if (
    !/^(?:please |i m |help me |could you |can you |i want to |i need to )?(?:how|what|who|why|where|when|which|is |does |do |can |teach|explain|understand|describe|tell me|show me|compare|define|walk me through|learn|difference)/.test(
      text,
    ) &&
    text.split(' ').length > 4
  )
    return null
  const short = {
    council: 'WF-M09',
    councils: 'WF-M09',
    macro: 'WF-M04',
    macros: 'WF-M04',
    coordinator: 'B08-01',
    orchestration: 'B08-01',
    graph: 'WF-M23',
    'prompt chain': 'WF-M07',
    'context recovery': 'WF-M03',
    shortcuts: 'WF-M05',
    'model comparison': 'B09-01',
    'agent handoff': 'WF-M22',
  }
  const topic = text.replace(
    /^(?:what (?:is|are)|what s|define|describe|explain|teach me about|tell me about) (?:the |an? )?/,
    '',
  )
  if (Object.hasOwn(short, topic)) return short[topic]
  const matches = [...examples].filter(([, entry]) => entry.subject.test(text))
  if (matches.length === 1) return matches[0][0]
  return matches.find(([id]) => id === article?.id)?.[0] ?? null
}
export function methodAnswer(q, article) {
  const id = methodId(q, article)
  if (!id) return null
  const { title, why, example, prompt, result, repair } =
    examples.get(id).lesson
  return [
    title,
    why,
    'Worked example · ' + example,
    'Copy this instruction\n' + prompt,
    'Expected result\n' + result,
    repair,
    'Source · ' + id + ' · WorkForge synthetic example',
  ].join('\n\n')
}
