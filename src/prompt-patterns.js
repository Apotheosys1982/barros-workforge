export const patterns = [
  {
    id: "B01-01",
    terms: "conversation idea discussion",
    purpose:
      "Start a conversation while you’re still figuring out what would be useful. You can dictate a rough thought exactly as it comes to you.",
    example:
      "I’ve recorded my grandparents telling stories. I love listening to them, but I can never find the part I remember. I’m unsure what to make of all this. Ask me one question that would help us decide where to start.",
    reasoning:
      "Describing the moment you get stuck gives the assistant a problem to explore. Asking for one question leaves room to steer the conversation.",
    check:
      "“What do you usually remember about a story when you go looking for it?” is a useful opening. If the assistant picks a public podcast immediately, correct that assumption.",
    revision:
      "I usually remember a place. Only my family can listen. Compare two private ways of finding a story by place using things we probably already have.",
    template:
      "I am trying to [rough idea]. What frustrates me is [friction]. Help me explore possibilities. Ask one question at a time about [circumstances]. Give me [how many] options with tradeoffs when there is enough context. Keep the choice open.",
    title: "Natural conversation",
    key: "B01-01",
  },
  {
    id: "WF-M03",
    terms: "recover resume context restart",
    purpose:
      "Resume a project in a fresh chat without making the assistant guess which decisions still apply.",
    example:
      "Help me pick up my family recording project. My early notes suggest a public podcast. My later decision limits listening to family. My current file list shows three recordings and no transcripts. Separate decisions, known facts and gaps. Suggest one reversible step I can take offline.",
    reasoning:
      "A dated decision or an explicit correction tells a new assistant which direction to follow. A file list establishes what exists without exposing anyone’s voice.",
    check:
      "A local index with columns for file, place and timestamp fits the decision. The three recordings give you three rows to start with. Places and timestamps remain blank until someone checks the audio.",
    revision:
      "I found a duplicate. There are only two distinct recordings. Adjust the plan and give me a restart note for a new chat that preserves the privacy decision.",
    template:
      "Resume [project] from [approved notes or excerpt]. The latest decision was [decision]. Retire [old assumption]. Preserve [limits]. Separate confirmed facts, unknowns and the next reversible action. Flag any contradiction before proceeding.",
    title: "Context recovery",
    key: "WF-M03",
  },
  {
    id: "B01-01",
    terms: "ideation brainstorm alternatives",
    purpose:
      "Explore different explanations for a problem before committing to a redesign.",
    example:
      "Students keep asking where to find the tutorial on captions. Its title is “Making your video accessible”. There’s no topic index. Compare renaming it, adding an index and leaving the site alone. For each option, give one reason it might fail and a way to investigate in an hour.",
    reasoning:
      "The same symptom could come from unfamiliar vocabulary or difficult navigation. Asking what could go wrong helps you choose a trial that separates those explanations.",
    check:
      "Try a paper list with a new title and another with a topic index. Watch where a new reader looks first. The current list gives you a baseline for comparison.",
    revision:
      "The course titles have to stay. Show me how to compare a short index with adding search keywords while keeping those titles intact.",
    template:
      "Explore [problem] for [people affected]. Compare [current approach], an alternative and waiting. Explain the strongest argument against each and design a small trial using [resources]. Do not select an option for me.",
    title: "Ideation",
    key: "method-role",
  },
  {
    id: "WF-M02",
    terms: "writing writer email note",
    purpose:
      "Give a reader enough information to make one decision. Tell the assistant which commitments you’re allowed to make.",
    example:
      "Write a warm invitation of at most 45 words to a relative who might record a story. Listening would be limited to our family. Participation is optional. Ask if they’d like to hear more. Leave dates open and return a draft for me to review.",
    reasoning:
      "A precise audience and one requested decision keep the message focused. A draft gives you a chance to catch promises that nobody authorized.",
    check:
      "“Would you be interested in recording a family story? Only our family would hear it. It’s entirely up to you, and I’d be happy to explain how it works before you decide.” The reader can say yes to more information without agreeing to record.",
    revision:
      "Make it sound like a text to someone I know well. Keep the privacy limit and the option to decline, and stay under 30 words.",
    template:
      "Draft [document] for [audience] so they can [decision]. Use [approved facts], [tone] and [length]. Omit [sensitive details]. Flag anything that needs confirmation. Return editable copy and a short revision note. Leave sending to me.",
    title: "Writing",
    key: "guide-order",
  },
  {
    id: "WF-M12",
    terms: "structured markdown yaml json",
    purpose:
      "Group a request so the assistant can see which facts, limits and checks belong together. Indentation can make a spoken idea easier to inspect.",
    example:
      "Plan a private listening session\n  Recordings\n    A · First apartment · 4 minutes\n    B · First job · 5 minutes\n    C · Leaving home · 3 minutes\n  Limits\n    Choose two recordings within eight minutes.\n    Keep the files local and leave invitations to me.\n  Return\n    Give both possible pairs, each total and a reason to choose each pair.",
    reasoning:
      "You could equally say “Pick two of these local recordings for an eight-minute family session. Give both possible pairs, totals and reasons. Leave invitations to me.” Numbering, Markdown headings or YAML-style indentation express the same relationships. In chat these are instructions. Software importing a configuration file may require exact syntax.",
    check:
      "A and C take seven minutes, leaving a minute for discussion. B and C take eight and use the whole session. A and B take nine, so they exceed the limit.",
    revision:
      "Keep the same recordings, but reserve two minutes of the eight for introductions. Tell me whether any pair still fits. If none does, propose one change and wait for my decision.",
    template:
      "Organize [rough instructions] into [Markdown, a numbered outline, or a YAML-style hierarchy]. Group each limit with the task it governs. Include [deliverables] and [checks]. Explain the hierarchy in ordinary language. Flag contradictions without inventing priorities.",
    title: "Structured prompts",
    key: "WF-M12",
  },
  {
    id: "WF-M19",
    terms: "hierarchy precedence priorities",
    purpose:
      "Show an assistant which instruction controls a conflict and which actions remain outside its authority.",
    example:
      "Prepare a public-facing draft\n  Standing limit\n    I decide whether to publish.\n  Current decision\n    Omit every unconfirmed name.\n  Earlier suggestion\n    Include a name to make the story vivid.\n  Source\n    A neighbor, possibly Kim, brought a basket of pears.\n  Deliverable\n    Write one warm sentence. Separately explain how you resolved the conflict.",
    reasoning:
      "A newer editorial decision can replace an older suggestion while an independent permission limit stays in effect. Naming each separately prevents a request for public-facing prose from becoming an instruction to publish.",
    check:
      "“A neighbor arrived with a basket of pears.” The name remains uncertain. The assistant can draft the line and explain the omission. You still control publication.",
    revision:
      "The name is now confirmed, but the neighbor wants to remain anonymous. Update the decision note and show which words must still stay out of the public draft.",
    template:
      "Reconcile [current direction], [standing constraints] and [earlier suggestions] for [task]. Preserve [non-negotiables]. Identify the governing requirement, the superseded advice, the permitted action and anything that still needs my decision.",
    title: "Instruction hierarchy",
    key: "WF-M19",
  },
  {
    id: "WF-M04",
    terms: "macro pascalcase shortcut",
    purpose:
      "Turn repeated instructions into a phone shortcut. PascalCase joins words and capitalizes each one. “Check the timing” becomes CheckTheTiming. Semicolons separate the steps.",
    example:
      "Help me turn voice notes into podcast outlines. Each time, use only my notes, omit uncertain names, plan the segments, check their total length and stop if the notes are missing. Write a reusable PascalCase prompt on one line with semicolons between steps. Aim for 1,100–1,500 characters if the detail warrants it. Suggest a separate short keyboard trigger. Supply a fictional request and show what to verify in its outline.",
    reasoning:
      "Keep the complete prompt as plain text. You can paste it directly or save it as Phrase in iPhone Text Replacement, with @@Outline or /outline as Shortcut. On Android use the active keyboard’s shortcut feature if supported. For Samsung Keyboard, the trigger is the Shortcut phrase and the prompt is the Expanded phrase. Verify the full text, add today’s request and review before sending.",
    check:
      "A short illustration is ReadMyNotes;OmitUncertainNames;OutlineTheEpisode;CheckTheTiming. The lesson includes a full-length Phrase. Expand it in a blank note and compare every step with the original. Keep the episode topic and running time in today’s message.",
    revision:
      "Keep the same exclusions and six-minute limit. Change today’s solo outline to a host-and-guest interview. Leave the guest’s answers open and check that all segments still total six minutes.",
    template:
      "Design a reusable PascalCase macro for [task] using [inputs]. Preserve [ordered steps], [must-keep rules] and [stop conditions]. Give me a complete single-line Phrase with semicolon-separated instructions around 1,100–1,500 characters, a separate short trigger for [keyboard and operating system], a plain text fallback, a blank for current facts, a fictional worked result and a second use. Explain how to test the replacement before sending.",
    title: "Macros",
    key: "WF-M04",
  },
  {
    id: "WF-M09",
    terms: "council panel reviewers",
    purpose:
      "Use one assistant to rehearse a disagreement before deciding which evidence to gather.",
    example:
      "Our library can host a live author interview without captions or release a recording with a reviewed transcript the next day. Simulate two perspectives. Have a host defend live participation and an accessibility reviewer explain what each format leaves out. Give the strongest objection to each option, one unresolved question and a small trial. Leave the choice to me.",
    reasoning:
      "Each role has a different concern. A single model can explore both, but only a real participant can tell you what works for them.",
    check:
      "A transcript may help someone follow a recording while leaving them unable to ask a live question. A private rehearsal can test the transcript. Ask intended attendees separately whether delayed questions would work.",
    revision:
      "Live captions are now available, but the captioner has only 30 minutes. Revisit the recommendation and keep any objection that still applies.",
    template:
      "Simulate a council for [decision] based only on [approved evidence]. Give [roles] different questions. Compare [options] with waiting. Identify assumptions, a material disagreement and the evidence that could change the recommendation. Keep all roles visibly simulated. Leave the decision to me.",
    title: "Council review",
    key: "WF-M09",
  },
  {
    id: "WF-M32",
    terms: "synthesis cross-model dissent",
    purpose:
      "Compare independent advice without letting the first answer steer the second. Give each available model the same approved brief in a separate conversation and save the original replies.",
    example:
      "A library is choosing between a live interview without captions and a recording with a reviewed transcript the following day. The goal is participation by as many readers as possible. Using only these facts, recommend a format or explain why you would wait. Distinguish evidence from assumptions. State the strongest objection to your recommendation and one observation that could reverse it.",
    reasoning:
      "Collecting the answers separately makes it possible to see where they differ. A model asked to play two roles gives you a simulation. Independent review requires actually obtaining separate responses.",
    check:
      "A claim that everyone can attend live has no support in the brief. If one reviewer values real-time questions and another favors transcript access, preserve both concerns. Mark unavailable reviews as missing.",
    revision:
      "Compare the replies I supply below with the original library brief. Quote each recommendation, flag unsupported claims and keep the strongest disagreement. Recommend one practical check before I decide.\n\nReview A — [paste original]\nReview B — [paste original or mark unavailable]",
    template:
      "Compare the separately obtained assessments [A], [B] and [other available responses] against [shared evidence]. Preserve material dissent and identify unsupported facts. Mark unavailable reviews as missing. Give me a recommendation, a limitation and a next check. Never fill in absent opinions.",
    title: "Cross-model synthesis",
    key: "WF-M32",
  },
  {
    id: "B03-01",
    terms: "coding website software html",
    purpose:
      "Give a coding agent a small idea, a concrete behavior and a file you can open for yourself.",
    example:
      "Build a single offline HTML file for planning an interview. Start with Opening, Story and Close at 2, 3 and 1 minutes. Use HTML labels and editable whole-minute fields, CSS that fits a phone and JavaScript that updates the total on every edit. Flag blank or negative values and withhold the total until corrected. Use no network resources. Return the file and opening instructions.",
    reasoning:
      "The labels describe the structure, the layout requirement guides presentation and the edit describes behavior. A single self-contained file lets you check the result by opening it directly in a browser.",
    check:
      "Turn off the network and open the file. The initial total is six. Change Story to four and look for seven immediately. Clear a field and confirm the total disappears until you enter a valid number.",
    revision:
      "Add a target length of eight minutes. Show time remaining or time over in words, update it after each edit and preserve the invalid-input warning. Return a revised copy and leave the original intact.",
    template:
      "Build [artifact] for [user] in [environment]. Use [synthetic sample input]. When I [action], I should see [observable behavior]. Preserve [existing features]. Return runnable files, opening steps and a recovery copy. Limit changes to [authorized scope]. Do not publish.",
    title: "Coding",
    key: "B03-01",
  },
  {
    id: "B04-01",
    terms: "dashboard visualization metrics",
    purpose:
      "Specify the decision behind a dashboard, then give the coding agent enough data to reveal a calculation error.",
    example:
      "Build one self-contained, offline HTML dashboard to locate billing differences. Start with these editable rows.\nItem,Ordered,Billed,UnitPriceUSD\nA,10,100,25\nB,5,5,10\nC,4,4,15\n\nSubtract ordered from billed. Multiply the signed difference by the unit price. Show row impacts, row count, matches, nonzero exceptions and net USD impact. Use horizontal bars extending from zero with signed labels. Recalculate on edit. Flag missing or negative inputs and fractional quantities. Include phone-friendly layout and opening instructions.",
    reasoning:
      "A signed bar shows direction. Counts show how many items need attention even when a credit cancels an overcharge. The table lets someone reproduce the arithmetic without the chart.",
    check:
      "A has 90 excess units at $25 each. Expect three rows, two matches, one exception and +$2,250. Change A’s billed count to 10 to reach zero, then to 8 for −$50.",
    revision:
      "Restore the original data. Add D with 10 ordered, 8 billed and a $25 unit price. Keep both exceptions visible. Show total overcharges and credits alongside the net, which should now be $2,200.",
    template:
      "Create [kind of dashboard] for [audience] from [sample rows and units]. Define [formula], [exclusions] and [invalid input behavior]. Include [chart and reason]. Deliver [file format]. Verify [expected result] and repeat with [changed input]. Explain local opening and independent checking.",
    title: "Dashboard creation",
    key: "B04-01",
  },
  {
    id: "B05-02",
    terms: "document claims excerpts",
    purpose:
      "Ask for a conclusion you can trace to the relevant words in each source.",
    example:
      "Can we tell whether video was approved? Revision A, approved, page 2 says “Recording format — audio only.” Revision B, unsigned draft, page 1 says “Recording format — audio and video.” Quote the relevant words with page and status. Explain what changed, what remains unconfirmed and what evidence would resolve it.",
    reasoning:
      "The later wording describes a proposal. Pairing each quotation with its status helps the reader tell what the document actually establishes.",
    check:
      "A supports audio only. B proposes adding video. The supplied excerpts leave video approval unverified. A reviewer should inspect the current approved revision before relying on a change.",
    revision:
      "A new approval note says “Revision B accepted for internal rehearsal only.” Keep rehearsal and public release separate. Show the source for each conclusion and leave any unsupported use unresolved.",
    template:
      "Compare [approved excerpts with page references] to answer [question]. Give exact source locations, distinguish observations from inferences and leave gaps visible. Apply [precedence rule]. Flag unresolved conflicts for me and avoid unsupported conclusions.",
    title: "Document analysis",
    key: "B05-02",
  },
  {
    id: "WF-M37",
    terms: "order delegation executor",
    purpose:
      "Turn a settled decision into instructions that another agent can act on within a defined scope.",
    example:
      "Draft a work order for a coding agent. Edit a copy of my local interview planner to add a live duration total. Preserve titles and CSV export. Use a fictional three-part plan of 2, 3 and 1 minutes. No publishing or network calls. Require the revised HTML, untouched original, opening instructions and a change record. Give a separate reviewer a check for recalculation and export. Leave dispatch to me.",
    reasoning:
      "Naming the executor, allowed files and return package gives the agent a stopping point. A reviewer can independently choose an edit the agent never used.",
    check:
      "The order should specify an initial total of six and require the exported durations to match what the reader sees. To verify the delivery, open the returned copy, change a value and inspect the downloaded CSV.",
    revision:
      "Add a dependency. The reviewer must receive the revised file and original requirement before testing. If the export differs from the screen, return the observed values for correction and preserve both copies.",
    template:
      "Prepare an order for [executor] to deliver [artifact]. Use [approved inputs]. Preserve [constraints]. Permit only [allowed actions]. State prerequisites, independent checks, evidence, recovery steps and the receiving reviewer. Keep it a draft for manual transfer.",
    title: "Agent work orders",
    key: "WF-M37",
  },
  {
    id: "WF-M14",
    terms: "verify verification acceptance",
    purpose:
      "Give a reviewer the original user goal so they can decide what the engineering evidence actually proves.",
    example:
      "A reader must be able to see the final sentence of a lesson while the composer is visible on a phone. The builder reports a successful build and provides one desktop screenshot. Explain which claims the evidence supports. Give me one phone test that could disprove the claim, what to record and when to withhold acceptance.",
    reasoning:
      "A build report speaks to construction. A desktop image shows one layout. The reader’s requirement concerns a different screen and an interaction that can change its visible height.",
    check:
      "On the phone, scroll to the end, open and close chat, then return to the last line. Record the viewport and controls throughout. If any words stay behind the composer, the requirement fails on that device.",
    revision:
      "The phone passes in portrait but hides the last two words in landscape. Write a correction request that preserves portrait behavior and requires a retest in both orientations.",
    template:
      "Review [delivered result] against [original objective] for [user and environment]. Use [evidence]. Identify the strongest supported conclusion, what remains unverified, and a new case that could disprove success. Distinguish observed checks from suggested checks.",
    defaultForModule: false,
    title: "Verification",
    key: "method-challenge",
  },
  {
    id: "WF-M17",
    terms: "intervention failure recurrence",
    purpose:
      "Turn a recurring defect into a check that would have caught it before release.",
    example:
      "Tapping a composer should visibly expand it into a full-screen chat when motion is enabled. A screen recording shows an instant jump when the keyboard opens, although the final frame looks right. Separate observations from possible causes. Design a comparison that isolates keyboard resizing and a repeatable regression check. Respect reduced motion.",
    reasoning:
      "A final screenshot cannot show a skipped transition. Comparing the same action with a stable viewport and a changing viewport helps narrow down when the defect appears.",
    check:
      "Capture the opening frames in both conditions. With motion enabled, look for continuous expansion without clipping. With reduced motion enabled, an immediate transition may be appropriate. Verify that focus and the close control remain usable in both modes.",
    revision:
      "The jump also occurs when the browser toolbar changes height without a keyboard. Update the hypothesis and include both triggers in the regression record. Leave the cause open until a controlled test distinguishes it.",
    template:
      "Investigate [failure] under [conditions]. Compare [intended behavior] with [observed result]. Separate known facts from proposed causes, identify a diagnostic that distinguishes them, and propose a durable control and a fresh recurrence case. Preserve [working behavior] and name who can close the issue.",
    title: "Corrective intervention",
    key: "WF-M17",
  },
];
