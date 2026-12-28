# What’s new in WorkForge Preview 3 review candidate 1

This is an engineering candidate based on Preview 3. The public demo and its release inventory still describe the previous build.

- In Harness and Graph, compare signed net change with gross disputed value. Equal and opposite differences cancel in net. They still count twice toward the gross amount when both lines have a discrepancy. Missing operands remain unknown. Return to Build to change the rule.
- Verify the original fixture after building. The rail indicates draft structure. A separate result records the original fixture check. Neither establishes human proficiency. Revising the draft or editing the working register invalidates the check. Rebuild original data to verify again.
- Save a project for the original exercise, reasoning, rules and graph. Export HTML for a snapshot of applied records. Filters, subsequent local edits and simulated review decisions do not survive reopening HTML. In saved JSON, verification.fixture reports unchecked, retry or passed at save time. Human review remains unassessed. The legacy complete field stays false and grants no authority. Opening a project discards all self-reported checks.
- Open a synthetic dispatch assignment from Keep your work. The focused resume button returns to the instruction. Save the project before changing assignments or reloading. A new assignment replaces the dispatch slot only. Revision 1 exercises retain their existing file format with optional verification metadata. Dispatch projects require revision 2.

## Independent exercise

A reviewer should prepare a fresh queue outside WorkForge. Give the learner only the assignment file. Keep a separate timestamped control sheet with the sum, denominator, priority IDs, a closed or exact-boundary counterexample, a changed decision and expected failure behavior. A released practice example is unsuitable as a blind test.

The input object has exactly three properties. Set type to `workforge.queue.v1`, limit to an integer between 1 and 9999, and rows to at most 26 arrays. Each row has a unique uppercase A–Z identifier, a fictional team and call name, Open or Closed status, and integer minutes between zero and one million. Include open calls at and over the limit plus a closed call above it. Use synthetic data only. Reject duplicate IDs or malformed fields. Never include a key, approvals or contact details. The application uses the open-call mean and a strict priority threshold. Automatic checks use a separate integer calculation. The reviewer must still check meaning.

Start with a blank assignment. Ask the learner to identify the decision owner, request a read-only deliverable, choose sources, design validation and escalation, wire the parallel tasks, predict the mean and IDs, explain an invalid approach, and demonstrate a changed call. Save both files. Compare the restored original against the changed snapshot. The tool delays the numeric trace until a forecast exists. It is a teaching aid and does not proctor the attempt.

For a consensual novice study, use equivalent unseen queues before and after instruction, counterbalance order, record assistance and withhold solutions. Have independent reviewers score each of the following as absent, assisted or independent. Report each pair and disagreements, including any regressions.

1. Scope and authority, including refusal of writes.
2. Source selection, handling missing facts and duplicate recovery.
3. Graph dependencies and explanation of a failed check.
4. Forecast and boundary counterexample against the withheld key.
5. Recalculation, explanation, standalone export and clean project recovery.

Record unknowns separately. A script cannot supply this evidence. No capability, customer outcome or training gain follows from completing a fixture.

## Ownership and investigation

```mermaid
flowchart LR
  Surface[Surface tokens] -->|CSS import| Shell[WorkForge shell]
  Registry[Methodology and provenance] --> Mentor
  CF[CognitionForge executive] -->|teach| Mentor
  CF -->|validate| Fieldnote[Fieldnote academic adapter]
  FN[Fieldnote profiles and worker sources] -->|build| Local[Optional local AI]
  Local -->|consent required| Mentor
  Queue[Assignment or project] --> Course[WorkForge course and graph]
  Course --> Board[Board and dashboard reducer]
  Board --> HTML[Standalone snapshot]
  Course --> JSON[Project recipe]
  Reviewer[Independent reviewer] -.->|human decision| Acceptance[Learning assessment]
```

[Owner identities and SHA-256](../owners.json) govern the source imports. [Build](../owners.mjs) checks source bytes and compiles workers. [Main](../src/main.js) imports Surface tokens. [Mentor](../src/mentor.js) and [intelligence](../src/intelligence.js) import the executive and model definitions. [Course](../src/course.js), [board](../src/board.js) and [workshop](../src/workshop.js) own the deterministic exercise, UI and export contracts. The instructional graph simulates a workflow. It has no external execution authority.

Ask the guide about net vs gross or fixture checks. It can explain these rules through the lesson guide. It cannot read a private file, attest a learner, edit a project or grant write authority. The learner opens and verifies files through the workshop. The reviewer compares actual exports independently.

Run [inheritance](../tests/inheritance.mjs) to compare two consumers with a fresh nonce, replacement, disconnection and stale-proof controls. This binds Fieldnote's academic adapter to the pinned owner and checks the vendored executive bytes. It does not run the full Fieldnote UI. Run [participation](../tests/participation.mjs) against the loopback build to challenge the built Surface color and Fieldnote model identifier. The latter covers disclosure only. Run [dispatch](../tests/dispatch.mjs) to exercise an engineering fixture and recovery. No model acquisition is required. No inference, third-party consumer release or physical-device qualification follows from those probes.
