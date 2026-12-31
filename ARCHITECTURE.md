## Project Studio · Review 01

The existing router mounts src/uplift/index.js under #studio/. The library and passage resolver own the lessons. The guide accepts a selected passage reference and an unsent draft on request. CognitionForge supplies the procedure for the practice cases. The application keeps its existing inference adapters. No model can authorize a change to a learner record.

The studio owns wf.uplift.v1. Its store uses one IndexedDB transaction for the active revision and its optional pre-import recovery point. Stale page tokens fail closed. Read-only questions in guidance.js inspect the selected lesson, work, evidence, practice, plan or group and link to the responsible surface. Explicit editor actions save changes. Personal recovery and team summaries use separate contracts. See [the review guide](docs/PROJECT-STUDIO.md).

## Review 011-A · ownership of a conversation

The canonical articles in curriculum/library.json supply readable instruction, alternate worked exchanges and sources. The reader and the guide use those same records. A displayed example has no execution authority. src/main.js holds the selected scope and the single composer. Fieldnote supplies the pinned visual and response pacing primitives. The compact reader can focus on its existing thread or switch to separate free chat.

CognitionForge invokes the registered procedures through src/mentor.js. src/conversation.js routes supported instruction and operations. src/project.js keeps user-provided observations, alternatives, explicit choices and corrections. src/plan.js compiles drafts subject to the held evidence boundary. src/threads.js reconstructs supported state from trusted procedures. The editable transcript in src/portable-thread.js stays local and includes no cross-thread reads. Only the operator can transfer it. Playground context stays on its separate, explicitly shared path.

Local inference can explain a bounded selection. src/intelligence.js owns its worker lifecycle and checks proposed language. A rejected answer cannot change a tool result. Reading, supported operations and exports remain available when inference is unavailable. See [operator and review guide](docs/REVIEW-011.md).

# Review 009.7 · Context and drafting

The single chapter store supplies lesson identities and worked examples. The same identity selects the applied example in src/method.js. src/mentor.js binds a chapter hash, recent in-scope turns, source and operation to the pinned CognitionForge registry. Its executor expands dependencies and calls the selected operation before validation and response assembly. A request to explain a term does not commission a work order. Domain procedures interpret supported quantities, build browser tools, draft documents, compare supplied responses and compile handoffs. No application effect is authorized.

WorkForge keeps a separate local conversation bank per chapter. The current revision and exact tool output are rechecked on import. The optional Fieldnote worker gets a bounded dialogue projection and never selects a tool. Unsupported storage leaves the guide active. The local interpretation is unverified prose. The chat presenter uses the inherited Fieldnote reveal and waiting indicator. See [operating and recovery notes](docs/REVIEW-R4.md).

## WorkForge 9.6 review architecture

The current workspace supersedes earlier workbook and dialog designs. Surface tokens support one rail, article and composer. The library supplies chapter topics, definitions, worked pairs and corrections. The same article index feeds the Guide. Model-free retrieval selects source facts or computes typed values. CognitionForge resolves select → evidence → prepare → teach. Preparation can return a local monthly dashboard, dependency report or draft brief. Only the user saves files. No operation has external write authority. Optional Fieldnote workers use existing acquisition controls. Playground messages remain source, revision and origin bound. The synthesis evidence hold is independent from conversational guidance.

See [the workspace guide](docs/REVIEW-R4.md). Earlier architectural notes follow.

## Instructional candidate 9.1

The chapter adapter joins curriculum/library.json to the existing registry and cases by stable ID. The reader, search, Mentor procedures and offline examples use the same records. The portable renderer runs both inside the lesson and in the downloaded file. Only JSON data passes back through validated restore. No learner code is executed. See [reading guide](docs/READING.md).

## Strategic Synthesis · engineering evaluation

[Curriculum and workflow](docs/SYNTHESIS.md) share WorkForge navigation, the existing executive order factory and Studio validators. CognitionForge routes evidence retrieval, packet construction and fingerprinting. The ledger replays local events against versioned fictional inputs. Only an explicit excerpt can enter optional assistance. Manual responses are untrusted data. Prompt comparison and Orchestration accept only deliberate copies. No remote model adapter or effect capability is registered.

## Playground candidate

[Conversation renderer, isolation, authority and recovery](docs/PLAYGROUND.md#architecture-and-recovery)

# WorkForge Preview 4

[Executive Operations](docs/EXECUTIVE.md) uses the existing browser shell, Surface tokens, lesson-aware mentor and work order contract. The pinned CognitionForge executive resolves a fixed dependency plan. Learner choices can introduce a controlled cycle to practice rejection. The approved procedures read only synthetic fixtures. Imports reconstruct local decisions using bounded replay. No URL, procedure or permission comes from model output.

The [workshop corrections](docs/WORKSHOP-REVIEW.md) document the separate dashboard checkpoint format and the source-backed runtime relationships.

[Current runtime responsibilities](docs/RUNTIME.md) · [Dependency pins](owners.json) · [Observed tests](verification/ACCEPTANCE.md)

The [applied curriculum](docs/ACADEMY.md) connects sanitized demand to scenarios, filterable artifacts, decision traces and portable exercise receipts. Existing runtime ownership stays unchanged.

The following diagram records the original proposal. Use the current runtime summary for implemented behavior.

## Portable workshop

The [workshop](docs/WORKSHOP.md) joins separately authored [chapters](curriculum/chapters.json), [commission fixtures](curriculum/commission.json) and [library cases](curriculum/cases.json) to the existing application. The shared validator accepts scoped thresholds while preserving the original defaults. WorkForge compiles the fixed board renderer with esbuild for portable HTML. Learner input is data. The workflow graph plans logical dependencies and illustrates execution within a bounded simulation. It has no external execution authority.

## Genesis design proposal

```mermaid
flowchart TD
LEARN[Learn] --> W[WorkForge instructional domain]
PRACTICE[Practice] --> W
BUILD[Build] --> W
W --> C[Proposed CognitionForge executive and validation]
W --> D[Deterministic lessons and evaluation]
C -. explicit consent .-> M[Optional browser-local inference]
C --> R[Methodology / evidence registry]
S[BARROS Surface candidate] --> LEARN
S --> PRACTICE
S --> BUILD
E[EIL inheritance and verification] -. governs .-> W
```

WorkForge owns lessons, examples, rubrics, learner state, instructional policy and experience. Inherit the coordinator by approved versioned integration, not by creating a replacement orchestrator; the domain admits only registered lesson and evaluation actions. Model adapters are optional interpreters, not permission authorities. Deterministic instructions, examples, exercises and exports remain functional with model disabled. Fieldnote is an inheritance candidate for model lifecycle, not academic curriculum. Surface supplies presentation standards; Ledger supplies evidence and negative controls. No dependency bytes bundled.

Learn presents a short concept and relatable example. Practice compares prompts using the same fixture/rubric. Build lets the learner draft, preview, validate and export a reusable instruction. Local persistence should be explicit and recoverable; avoid learner data transmission by default. No arbitrary tool calls or external effects.

[Inheritance](architecture/INHERITANCE.md) · [Runtime boundaries](architecture/RUNTIME-BOUNDARIES.md) · [Lifecycle](specifications/MODEL-LIFECYCLE.md) · [Superiority](specifications/SUPERIORITY.md).

## 009-B R3

The canonical library owns chapter explanations and counterexamples. The reader and bounded Mentor retrieve the same material. The existing executive routes answers. The local index scores chapter terminology with document frequency and favors current context. Explicit navigation and supported calculations take precedence. These are bounded heuristics with no general semantic guarantee. The reader reuses the workshop graph and YAML parser. Synthesis projects a quarantined order through review.js and verifies it against the session copy at the consumer. See [the review protocol](docs/REVIEW-R3.md).

### Operator guides

The article store owns guide payloads alongside the existing chapter. Discovery, reader, artifact actions and context selection consume that same payload. The registered guide procedure follows selection, evidence retrieval and approval checks. Only trusted lesson material is downloadable from that procedure. Natural-language drafting and instructions for a separate agent retain distinct procedures. A received document, a generated explanation or a login cannot authorize external action. The source response remains visible when local interpretation is selected. See [operator materials and checks](docs/REVIEW-R4.md#build-a-working-environment).

## Studio 4 motion

WebMNEM Motion Layer v0.2 supplies the three CSS files in src/motion. The June 13 renderer-native upgrade checksums are pinned in verify.mjs. The first-party files remain byte-identical. BARROS Surface v0.1.0 still owns the foundation. WorkForge adapts SV2's panel to the left edge. CSS transitions move the mounted rail, fade its backdrop and reclaim the desktop workspace. The shared page transition rules apply to supported navigations. The drawer itself changes state within one document.

The user's menu, keyboard and navigation actions control visibility. The same state determines focus, inert content and aria-expanded. Motion carries no authority and is independent of model or storage access. Scroll gestures change the layout once and use the browser's Web Animations API to move the bars from their previous positions. Reduced motion and unavailable animation APIs keep the final layout usable immediately. The reviewed reply presenter still owns text pacing. Test with node tests/studio-motion.mjs against the local preview, then tests/studio-history.mjs and tests/composer-viewport.mjs with WF_URL set to the preview. These checks establish interaction behavior only.
