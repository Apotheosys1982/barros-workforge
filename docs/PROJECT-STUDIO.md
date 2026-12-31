# Review and recovery

Open /#studio/home on a loopback origin. Use fictional information. This is a device-local learning workspace. A second port, profile or device has its own data. Returning to an older build leaves the separate workforge-learning database in place. Back up selected personal records first. Keep the old profile until you have inspected the restored copy.

## Follow the evidence

| Surface | What to inspect | Who decides |
| --- | --- | --- |
| Paths, Tutor and Notebook | Switch roles, select a passage, ask for another explanation and search a saved note. Compare the source text with the download. | The learner selects the material and sends any draft. Chat alone never records a project decision. |
| Projects | Compare the current artifact with a changed constraint, recalculate from the inputs and inspect what still needs review. | The learner saves the revision and requests checks. A person must judge whether it works in context. |
| Simulations and planning | Revisit a disputed fact, try a different escalation and compare priorities with the recorded baseline. | The learner chooses a branch and edits milestones. The roles are simulated. No external action occurs. |
| Portfolio | Inspect the manifest, source references, original and changed work, and check results. | Choose records, export, preview a JSON import and confirm it. Undo before another import or explicitly discard the previous recovery point. |
| Facilitator | Compare the denominator, evidence status, role coverage and missing reviews against separately shared summaries. | Consent covers one selected summary. Import, revocation and deletion are local. A downloaded copy already given to someone else cannot be recalled by the app. |

Use Portfolio JSON for recovery. Markdown is a readable record. Keep facilitator summaries separately. If you see a stale-tab error, preserve any unsaved typing separately and reopen before editing. Duplicate, changed or unsupported bundles should leave current work intact. This first schema has no previous Project Studio version to migrate. It does not import legacy conversations. Digests detect changes but do not establish authorship.

## Repeat the checks

Use Node 22 and the locked dependencies. The adjacent workforge-owners directory must match owners.json, including the Surface manifest and CognitionForge sources. Use npm ci on a clean machine with the approved inputs. Install compatible Chrome and Playwright WebKit for browser tests. The static review build can run independently of the authoring checkouts.

```sh
npm run build
npm test
python3 -m http.server 4951 --bind 127.0.0.1 --directory dist
```

In another shell in the same checkout run

```sh
export WF_URL=http://127.0.0.1:4951
node tests/uplift-learn-ui.mjs
node tests/uplift-project-ui.mjs
node tests/uplift-roundtrip.mjs
WF_TEAM_URL=$WF_URL node --test tests/uplift-team.test.mjs
```

The four full Playground applications require separate approved owner checkouts and builds matching playground/registry.json and playground/artifacts.json. Set WF_OWNERS to their parent. A recovered Fieldnote distribution may be selected with WF_FIELD_DIST only for the local server. It must satisfy the same digest. Run `node playground/serve.mjs --studio` and in a second terminal run `WF_URL=http://127.0.0.1:5840 node tests/studio-playground.mjs`. The four embedded practice scenarios also work in the static build.

Use new data to repeat the project without a walkthrough. Ask the learner to explain the result, identify an error and adapt the method to another field. Record actual rework, time and assistance separately. Automated runs do not answer those questions.
