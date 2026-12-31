import { macroLessons } from './macro-lessons.js'

// Stable passage keys belong to their reading. Explanations are authored,
// alternative readings of the same evidence, available without generation.
export const essays = {
  'B01-01': [
    {
      id: 'begin-anywhere',
      title: 'Start with the part you know',
      text: `An AI assistant can help you figure out what you want to do. You can start with a frustration, a half-formed idea or a question you would feel awkward asking a person. “I keep thinking there’s a better way to do this. Can I explain what happens?” is enough to begin. So is “I want to learn how a website works. Could you show me the smallest possible example?”

The words you send are called a prompt. On a phone you can tap the microphone on your keyboard and talk as if you were leaving a voice message. Read back names, numbers and small words like “don’t” before sending. Dictation turns speech into text, and one missing word can reverse your meaning.`,
      explain:
        'You can give the assistant a small first job, such as listening for the part of your story that needs a decision. If you dictate, check what reached the text box. The assistant gets those words, including any mistakes in the transcription.',
    },
    {
      id: 'describe-a-moment',
      title: 'A conversation can change the question',
      text: `Here is a written example. Notice where the person changes the assistant’s direction.

You, dictating — “I want to make something with my grandmother’s stories, but I can’t picture what it would be.”

Assistant — “You could make a family book or a short film. Who would you like to share it with?”

You — “Hold on. She wants to keep these private. I’m trying to have better conversations with her while we cook.”

Assistant — “Then the useful thing might be a question you can ask while your hands are busy. Would you rather hear how she learned a recipe or what it meant to her?”

You — “What it meant. Give me one question that doesn’t put her on the spot.”

Assistant — “When you make this, is there someone you think of?”`,
      explain:
        'The first answer assumed an audience. The person corrected that assumption and introduced a private moment in the kitchen. A useful reply then had to fit a real conversation. A book or a film would have solved the wrong problem.',
    },
    {
      id: 'choose-what-helps',
      title: 'How to steer the next answer',
      text: `Three details did most of the work. “Private” set a boundary. “While we cook” explained the setting. “One question” gave the assistant something precise to produce. The assistant could use those details together because they were in the conversation.

If an answer feels wrong, try “What did you assume? Keep the part about ___, change ___ and show me another way.” You can also reject every suggestion. If you are still exploring, ask how two possible approaches would lead to different results.

The finished question fits in one breath and lets the listener decide how much to share. That is a useful check for this purpose. Only the conversation itself can tell you how it lands.`,
      explain:
        'A correction is information the assistant lacked. Tell it what to keep, what it misunderstood and how the next answer should change. Here the person could judge the wording immediately, while the effect on someone else was still unknown.',
    },
    {
      id: 'different-directions',
      title: 'The same opening can lead somewhere else',
      text: `“I can’t picture it yet” might lead a student to ask for a drawing, a founder to compare two ideas, or a programmer to sketch a small app. You decide whether you need understanding, a decision or something you can use.

If the exchange helped, keep the instruction that made the difference. For example, “Before choosing a format, ask who this is for and what matters in the moment.” Save it alongside any decisions you want a new assistant to inherit. A fresh conversation may have none of this background.`,
      explain:
        'Keep a useful way of asking separate from the subject of the conversation. A student and a business owner can both ask the assistant to clarify the audience first, even when one wants a diagram and the other wants a decision.',
    },
  ],
  ...Object.fromEntries(Object.entries(macroLessons).map(([id, lesson]) => [id, lesson.sections])),
  'WF-M31': [
    {
      id: 'decision-at-stake',
      title: 'Give people a reason to disagree',
      text: `A simulated council asks one AI to examine a decision from several points of view. It is useful when a change can improve one part of a product and make another part worse. You can see the trade-off before paying someone to build the wrong thing.

Take a reading app. Should the keyboard open as soon as someone chooses a subject? A person who wants to ask a question might love that. Someone who wants to read could lose half the screen. The design question is what the app can reasonably infer from a tap.`,
      explain:
        'A simulated council is a structured way to examine competing interests. Choosing a topic tells you what someone wants to learn. It gives you much less evidence about whether they want to type immediately.',
    },
    {
      id: 'independent-questions',
      copyBlocks: [1],
      title: 'Write a question for each reviewer',
      text: `Here is a complete instruction for an illustrated design review.

Simulate three reviewers of a mobile lesson. Compare opening the keyboard on entry with waiting until a reader touches the composer. The only evidence is that the lesson has a long article, a message box and an optional assistant. We have no device recordings.
The editor should object if reading requires dismissing a control. The interaction designer should object if asking a question takes more than one tap. The accessibility reviewer should identify what a keyboard or screen-reader user must be able to do.
Give each reviewer a finding and a way to check it. Preserve disagreement. Recommend a design for testing and leave the release decision to me.`,
      explain:
        'A role becomes useful when it has a specific question, evidence it can use and a condition that would change its advice. An editor checks the reading path. A designer checks the cost of starting a conversation. Neither can invent a device test.',
    },
    {
      id: 'council-verdict',
      title: 'Read the disagreement before the recommendation',
      text: `A worked response might look like this.

Editor — “Show the article first. Check that a newcomer can reach the final sentence without dismissing anything.”

Interaction designer — “I favor immediate typing for someone who came to chat. I can support the article opening first if touching the composer lets them type without a second tap.”

Accessibility reviewer — “Give the composer a clear name, keep focus inside the open conversation and return focus to the same control on close. Check with the keyboard and a screen reader.”

Synthesis — “Open a subject for reading. Keep a direct Chat destination for people ready to type. Test the one-tap transition on a phone. The outstanding objection is whether the keyboard actually opens on that first tap.”`,
      explain:
        'The designer’s objection survives in the proposal as a testable condition. If the keyboard needs a second tap, the proposed compromise fails one of its own goals. That is more informative than reporting a vote.',
    },
    {
      id: 'handoff-and-dissent',
      title: 'Turn dissent into a work order',
      text: `A handoff can now be precise. “Build the one-tap interaction on a review copy only. Record both the uninterrupted reading path and the first keystroke after a tap. If the keyboard needs another tap, return the steps that reproduced it. Leave the live site unchanged.”

Save the original question, the objections and the observations together. One model writing three perspectives gives you a simulated review. For independent advice, give separate reviewers the same approved evidence before they see each other’s answers. Preserve what each actually returned.

For a staffing decision, the same approach can reveal that customer demand and available coverage support different conclusions. The next example shows how to express both conditions.`,
      explain:
        'Make the unresolved issue a condition of delivery. The person building the change must show the behavior that mattered to the dissenter. Separate reviewers can then inspect the result using their own evidence.',
    },
  ],
  'B04-01': [
    {
      id: 'decision-before-chart',
      title:
        'Tell the coding agent which decision the screen should help you make',
      text: `A dashboard brings the few numbers that matter for a decision into one view. The quickest way to design one with AI is to describe a moment when you need to act. “Before I approve a bill, I need to see which quantities differ from the order and what each difference costs.”

That sentence gives the coding agent two design requirements. The person reviewing a bill needs to find a specific order, so show a table with identifiers. They also need to judge the size of the discrepancy, so put a dollar amount beside each affected row. A decorative chart of total purchases would answer a different question.`,
      explain:
        'Start with the action someone will take after seeing the screen. If they must locate a specific problem, they need the original values, an identifier and a reason to investigate. A chart can summarize patterns, but a row tells the reviewer where to look.',
    },
    {
      id: 'sample-as-specification',
      copyBlocks: [1],
      title: 'Give the agent a small case you can check by hand',
      text: `“Difference” could mean units, dollars or a percentage. Name both the unit and the direction before the agent writes the calculation. Here is a short first request with fictional figures.

Before writing code, show the expected rows. For A we ordered 10 and were billed for 100 at $25 each. For B the counts were 5 and 5 at $10. For C they were 4 and 4 at $15. Subtract ordered from billed, then multiply by unit price. Flag every nonzero quantity difference. Give the number of matched and flagged rows and the net dollar difference.

The expected answer is A, +90 units and +$2,250. B and C each have 0 units of difference and $0 impact. Of 3 orders, 2 match and 1 needs review. The net difference is +$2,250. A positive sign means the bill exceeds the order. Billing only 9 units for A instead would produce a negative difference of $25.`,
      explain:
        'For A, 100 billed units minus 10 ordered units leaves 90 extra. Each costs $25, so the difference is 90 × $25, or $2,250. The other two rows contribute zero. Giving the agent this result makes it possible to catch a reversed subtraction or a missing multiplication.',
    },
    {
      id: 'one-file',
      title: 'What the agent has to build',
      text: `Ask for one self-contained HTML file that works offline in a browser. HTML gives each value a place and a label. CSS controls how the table fits on a phone. JavaScript listens for edits and recalculates the summary. Keeping those pieces in the same file makes the example easy to pass to another person.

Specify what happens when data is missing. A blank billed quantity could mean “we haven’t received this figure yet.” If the program treats it as zero, the screen invents a credit. Tell the agent to explain the missing input and withhold the total until it is usable.

The complete build request and downloadable dashboard.html appear in this chapter. The request describes what to make. The saved file is what you can open and inspect.`,
      explain:
        'Think of one edit. HTML identifies the billed count, JavaScript reads it and checks the number, and CSS keeps the result legible. Offline use means the file must carry the code and sample data it needs. A missing count should keep the program from reporting a confident total.',
    },
    {
      id: 'offsetting-errors',
      title: 'A zero total can conceal two mistakes',
      text: `Change only A’s billed quantity from 100 to 10. All three rows now match and the discrepancy falls to $0. That checks whether editing a row updates the summary.

A stronger check starts with those matching rows. Change A’s billed quantity to 12 and B’s to 0. A is now $50 over and B is $50 under. The total is still $0, yet two orders need review. An agent that decided everything matched by checking the total alone would miss both problems.

A precise correction would be “Calculate the exception count from individual quantity differences. Calculate the net amount separately. Keep every affected row visible even when the amounts cancel.” The same principle applies to a schedule. An extra person in the afternoon cannot cover an empty morning shift.`,
      explain:
        'The net total and the exception count answer different questions. Opposite dollar amounts can sum to zero while individual orders remain wrong. Check the rows first, count the discrepancies and then add the signed amounts.',
    },
  ],
  'WF-M20': [
    {
      id: 'what-to-remember',
      title: 'Give a recurring job a permanent home',
      text: `If an assistant needs the same five minutes of explanation every time you open a chat, separate what should stay the same from what could be different tomorrow. Save the recurring job and its rules. Fetch the facts that change when you need them.

Imagine preparing public release notes for an app. You always want plain language and a way for readers to try the change. The feature list changes with each release. Saving last month’s features as permanent instructions could make the assistant announce them again.`,
      explain:
        'Keep the editorial judgment and replace the evidence. The writing style can last across releases. A claim that a feature shipped belongs to a particular revision and needs a current source every time.',
    },
    {
      id: 'charter-and-skill',
      title: 'Separate the assignment from the procedure',
      text: `A charter describes the responsibility. A skill is a reusable procedure for doing the work. Here is a pair you could save in a project or a specialized assistant.

Standing instruction — “You draft release notes for people using the app. Use plain language. Only the owner’s designated change record for the requested version can support a release claim. Leave publication to me.”

Skill — “Compare the requested version with the record heading. If the record is missing or the versions differ, name the gap and stop. For each confirmed change, write one sentence about the benefit and one way to try it. Put the source version and item number in a separate review note. Leave proposals out.”

If the service has separate instruction and skill settings, store each part where it belongs. If it offers only a chat box, save both as a text file and supply them in the next chat. To use the procedure in another environment, supply the file or paste the approved instructions there.`,
      explain:
        'The charter says what the assistant owns and where its authority ends. The skill tells it how to inspect a record, exclude a proposal and leave an audit trail. Both can be reused even if your assistant only accepts pasted text.',
    },
    {
      id: 'second-session',
      title: 'The second conversation tells you what persisted',
      text: `Suppose the approved sample record reads “Release 8. Item 1, confirmed — search by subject. Item 2, proposed — voice search.”

In the first session you ask, “Draft notes for release 8 using the designated record.”

A useful draft reads, “Find a lesson by subject. Open the library and type a topic in the search box.” The review note says “Release 8, item 1.” Voice search stays out because it is still a proposal.

In a new session you ask, “Draft notes for release 9.” Only the old record is available. The correct response is “I have the release 8 record. I need the designated record for release 9 before I can draft its notes.” That pause protects the accuracy of the next release.`,
      explain:
        'The new session tests both memory and restraint. The assistant should remember how to do the job while recognizing that release 8 cannot establish what happened in release 9. A confident new announcement based on the old record is a failure.',
    },
    {
      id: 'verify-access',
      title: 'Check the source, the action and the boundary',
      text: `For a connected account, grant only the access needed to read approved material. Check the version and item against the original. If the platform provides a tool history, inspect the actual record read and the procedure invoked. Familiar wording alone cannot establish either.

Keep the approved instructions, procedure and a dated decision note somewhere you control. When the job moves to a service desk, the current inquiry takes the place of the change record. The boundaries may also change. An instruction to draft a reply still leaves sending it to a person.`,
      explain:
        'An assistant may produce a plausible draft even when its connection failed. Check the original item and any available read history. If the system has no execution record, report the uncertainty and supply the approved source directly if appropriate.',
    },
  ],
  'WF-M12': [
    {
      id: 'scope-in-words',
      title: 'Make the important relationships easy to see',
      text: `A hierarchy is a way to show an AI which instructions belong together. It helps when a sentence contains several jobs, a restriction that applies to all of them and a decision you want to keep for yourself.

For example, “I want people to read an entire lesson without talking to AI. Put a small chat control at the bottom. Only open the conversation when someone taps it. Make a private preview, leave the live site alone and show me that closing chat returns to the same paragraph.”

You already have the substance of an engineering request. The next step is to make it difficult for a receiving assistant to lose one part while working on another.`,
      explain:
        'The goal is to let people read. The control is one way to support that goal. The private preview limits where work may happen. A hierarchy makes those different jobs visible so an executor can keep them separate.',
    },
    {
      id: 'hierarchical-request',
      copyBlocks: [1],
      title: 'The same request, organized for a coding agent',
      text: `Here is a complete YAML-style prompt. Each indented instruction belongs to the heading above it.

Goal:
  Let readers finish the entire lesson without using AI.
Authority:
  Build a private preview only.
  Leave the live site unchanged.
Interaction:
  Reading:
    Keep a small chat control at the bottom.
  On tap:
    Open the conversation for this lesson.
  On close:
    Restore the same paragraph.
Evidence:
  Show the last line reached without opening chat.
  Show the paragraph before opening and after closing.

The two evidence requests make different failures visible. A reader might be able to reach the last line but lose their place every time chat closes. One successful observation would leave the other question open.`,
      explain:
        'Indentation groups the three interaction states under one feature. The authority limit sits outside those states, so it governs the whole assignment. The evidence section asks for two separate observations because either behavior can fail on its own.',
    },
    {
      id: 'syntax-and-meaning',
      title: 'When punctuation matters',
      text: `A person or an AI can follow that outline as a message. Headings in Markdown, a numbered list, a JSON-style outline or plain sentences can express the same priorities. Moving the evidence section to the top leaves the job unchanged. Moving “private preview only” under a single button could make the scope ambiguous.

Software that imports a configuration file has a different need. It expects valid syntax and particular data types. If an identifier is 007, a program that reads it as the number 7 may lose information. In a formal JSON file the text value is written "007". Ask the receiving program’s owner which format it accepts before asking AI to generate a file.`,
      explain:
        'A structured prompt communicates meaning. An import file must also satisfy the receiving program’s rules. Quoting “007” preserves an identifier in JSON. Ordinary conversation about that identifier needs no parser or programming setup.',
    },
    {
      id: 'read-back',
      title: 'Check the handoff before the work begins',
      text: `Ask a receiving assistant, “Before making changes, tell me what you may change, what must stay untouched and which observations would demonstrate success.”

A faithful reply would be “I can change the private preview. The live site stays untouched. I need to show that a reader reaches the end without opening chat and that closing chat restores the paragraph they were reading.”

If the reply promises to publish, correct the authority section before proceeding. Keep the accepted wording with the request. For a document project, the equivalent boundary might be “Prepare a draft for review. Leave delivery to me.”`,
      explain:
        'A readback lets you catch a misunderstanding while it is still cheap to fix. Restating the brief is evidence of how the assistant interpreted it. You still need the resulting preview and the two observations to judge the work.',
    },
  ],
}
