# What’s new in WorkForge Preview 5 candidate 2

[Open Chat](https://review009b--barros-workforge.netlify.app/#chat) · [Open Playground](https://review009b--barros-workforge.netlify.app/#playground) · [Stable Preview 4.1](https://barros-workforge.netlify.app/)

This is a separate evaluation build. Keep one tab open. Start with the guide and use fictional records only. The separate preview domain has its own storage, so a cached model on another origin will not appear here. There is no need to download another copy.

## Try the corrections

Ask the guide to reconcile 27 cartons ordered against 22 cartons received. Follow with “Actually 24 cartons arrived.” Check the revised hold and the evidence you would need before stating a cause. Give whole counts and keep corrections in the same conversation. The guide carries the preceding learner turn for explicit revisions. Restate both quantities after a detour.

In ClaimsForge select an order, check it, correct the entry and review the simulated approval. Check the knowledge question at each step. The selected order has its own status, separate from the exercise score. Sharing samples the record again. A status observed earlier cannot establish a later change.

In Fieldnote ask for a Miramar course prerequisite even if you have not completed it. Check the source date. Eligibility needs confirmation from the college.

### Prepare an independent review

Open **Independent case** in the practice panel and start a fresh case. For documents, save the new source and import it inside the workspace. The ordinary practice example is a different record. In Fieldnote use the assigned course. Leave the relevant source open, enter your finding, state a decision and explain what evidence could change it. Check the review. Correct any errors, then export the JSON before leaving.

The review records the source reference, decision, rationale, checks, attempt number and whether you requested a hint. Keep the original source with it. Share only fictional information. A reviewer should reproduce the finding and assess your reasoning separately. The file is editable and cannot certify who performed an action.

[Retest and delivery checks](../verification/retest-006/README.md) · [Engineering checks and remaining limits](../verification/acceptance-005/ACCEPTANCE.md)

![Chat on desktop](screens/playground/chat-1440-welcome.png)

## Have a conversation

Pick the active lesson in the top bar. Ask “Show an example”, follow with “Change one assumption”, then ask for sources. Press Enter to send or Shift+Enter for a new line. The arrow changes to Stop during inference and Show full answer during the reveal. The guide retrieves approved teaching material and may decline unsupported questions. Try “Draft work order” to turn the current subject into a reviewable assignment.

Use New chat for a fresh thread. Settings holds prior threads, the option to save conversations on this device and the deletion control. Keep at most 20 archived threads and 24 exchanges per thread. The lesson Mentor remains available. Progress and history use separate opt-ins. Local storage is unencrypted.

The Study guide button opens local model settings. Check eligibility, storage, model and download size. Only a labeled download grants acquisition. Use Verify & start for a complete cache. Choose Use local AI on a turn to request an extra, unverified interpretation. Cancel or unload before removing files. No cloud fallback. The [model guide](RUNTIME.md) explains responsibility boundaries. The three lights show pending work. Fieldnote validates first and then reveals text progressively, with immediate text under reduced motion. Generated text grants no authority.

[Phone welcome](screens/playground/chat-390-welcome.png) · [Thread](screens/playground/chat-390-conversation.png) · [Reduced viewport](screens/playground/chat-390-typing.png) · [Pending](screens/playground/waiting.png)

## Practice with applications

Each launch opens a dedicated evaluation origin and initializes a fresh exercise. Use Free explore to give the application the full area, then return to Guided practice. Switching applications removes the previous frame. Export needed work before leaving. RealtyForge can write its dedicated browser database until the next clean launch. These origins do not share saved records with the standalone sites.

| Workspace | Investigate | Independent check |
|---|---|---|
| [Fieldnote](screens/playground/desktop-fieldnote.png) | Ask about Miramar PHYS 196. Compare the two prerequisites, detour and recover the plan. | Challenge the inference that a listing guarantees transfer. |
| [ClaimsForge](screens/playground/desktop-claims-review.png) | Download the practice JPEG, import it in Upload document and inspect OCR. Change one entry. | Recalculate quantity × price, check the registry and inspect the simulated decision history. |
| [RealtyForge](screens/playground/desktop-realty-review.png) | Inspect a fictional transaction. Read the unsigned amendment and inspect the old deadline. | Reject ambiguity, preserve the original and draft a request without sending it. |
| [Lex 4i](screens/playground/desktop-lex-review.png) | Inspect the timeline. Adding the practice image replaces sample evidence. Verify a false quotation and an exact one. | Cite the matched passage, save a revision, review and export the fictional PDF. |

Check answer scores the displayed question. Try another knowledge question changes the assumptions without changing the application record. Share result with Mentor transfers only the synthetic exercise outcome and a bounded visible-state label. Ask “Explain my result”. No raw records, filenames or answer text are shared. A visible label is an observation, not proof of an operation. Each app retains its own approval and export controls. Close the contextual mentor to clear the shared conversation.

## Architecture and recovery

~~~text
WorkForge → lesson or dedicated conversation → CognitionForge → reviewed guide
                                                          ↘ optional Fieldnote worker
Playground → one isolated owner application → enumerated observation
                                             ↓ explicit share
                                       session-only Mentor
~~~

[Registry](../playground/registry.json) and [artifact digests](../playground/artifacts.json) bind the four release revisions. [Owner lock](../owners.json) pins Surface, CognitionForge and Fieldnote. The build scopes Fieldnote renderer functions and style rules to WorkForge, including the landscape, pending lights and reveal. The browser consumes the real owner distribution for each exercise. The Fieldnote evaluation excludes model workers and offline registration. The host verifies source window, origin, revision, release, operation and signal before scoring. Each launch gets a fresh revision. No raw application action API is exposed.

Chatverse informed the focused workspace, Surface Assistant the separation of intent and authority, MicroForge the application manifest, Remote Gateway the restricted boundary and VoiceForge the reviewed handoff. These are design references. No additional runtime rights are claimed. Preserve owner notices, compiled evaluation scope and controlled dependencies. No source redistribution of owner packages. Lex uses its public demo mode.

Authorized developers can run the owner recovery command in [baseline recovery](../recovery/RECOVERY.md), npm ci, npm test and npm run build. Set WF_OWNERS to a separate directory containing the four repositories named in the registry, checked out at the listed commits. Build Fieldnote, RealtyForge and Lex at their roots and ClaimsForge in 04_Apps/Sandbox, with locked packages. For Lex run node tools/dependencies.mjs before npm ci. For RealtyForge provide the authorized priv inputs matching dependencies.sha256, including the controlled runtime, its notice and the ClaimsForge reader. Keep these outside WorkForge. Run the following from WorkForge.

~~~sh
node playground/serve.mjs
# Separate shell, same directory
export WF_URL=http://127.0.0.1:4840
node tests/playground.mjs
node tests/reviews.mjs  # Chrome and command-line Tesseract
node tests/cache-negative.mjs  # disposable Chrome storage
node tests/chat-mobile.mjs
node tests/inheritance.mjs
node tests/browser.mjs
~~~

The host verifies reviewed digests before listening. Do not repin to make a failed check pass. Use node playground/serve.mjs --stage for static draft directories. Isolate each directory outside the repository before any authorized Netlify upload to prevent project-level header precedence. Run node tests/recover-preview.mjs to compare anonymous responses with staged assets. The 009-B review uses five isolated review addresses. See [hosted review](REVIEW-009B.md). Preview 4.1 remains unchanged.

## Independent review

the review operator should choose previously unseen records, seal expected values and capture whether each learner needed guidance. Test a new catalog constraint, changed SKU, unsigned date conflict and misleading quotation. Require the learner to explain a failed assumption, recover after interruption and export evidence. Recheck keyboard and screen reader interaction on a physical iPhone. Record assistance separately from success. Escalate any unexpected download, unsupported answer, data crossover or blocked approval. No production promotion follows automatically.
