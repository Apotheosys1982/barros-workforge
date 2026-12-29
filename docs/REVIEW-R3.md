# WorkForge · 009-B R3 evaluation

Start with synthetic records and one browser tab. No model or provider account is needed. The mobile browser profile is an emulation. No physical-device result is inferred.

## Reproduce the learning flow

1. Open Library and select a chapter. Read the decision, predict the result and try to break it. In Observe choose Copy prompt. For an actual run, submit it to an approved assistant yourself. Keep the exact request, response, model identity and first artifact. Never run unreviewed generated code.
2. Change one requirement with Load revision. Save the second reply separately. Test the expected difference against the original source. A supplied reference output is only a comparison. On mobile, a Files preview may omit scripts. Use an approved browser host for reviewed files and mark unobserved behavior unknown.
3. In Build, select the reported mode only after an actual run. Record help received. Reopen the exported work and have another person test a materially different case without prompting. Preserve the first blocker.
4. Ask Mentor a question in different words. Change the numbers, switch topic, ask a follow-up, request the source and try an unsupported action. Check the answer against the actual source, next action and limits. Route matches alone do not count.
5. For YAML try a valid route then quote the Boolean, omit the route and restore it. For the graph add Review as a prerequisite of Capture. Verify the cycle stops work, then remove the edge. For the read guard try approval, missing receipt and a repeated attempt. The lookup uses an in-memory fixture with a simulated timeout. It does not contact a remote API or MCP server.

## Inspect the evidence boundary

The version 2 synthesis envelope carries held claims with source paths and packet and decision references. The untrusted draft preserves the supplied language as data. The active task is comparison only. A file digest cannot establish the truth of any narrative. Keep the original downloaded YAML. After submitting the file check, export again for the held final observation. The second file differs. Recovery of a compatible earlier order requires repeating the file check. In Orchestration inspect the held draft, stage a simulated artifact and compare in Verification. Editing a frozen field, removing a hold or using a retired revision must fail. No external execution is available. The application does not authenticate arbitrary third-party YAML.

## Rebuild

Check SHA256SUMS, extract the source, then run `shasum -a 256 -c verification/SHA256SUMS`. Follow docs/RUNTIME.md and owners.json for separately authorized owner checkouts. Use Node 22.22.3, npm ci, npm test and npm run build. Compare with BUILD-SHA256SUMS. Use the pinned application distributions via WF_OWNERS and node playground/serve.mjs --stage. Check verification/review-009b-r3.json against the staged files. Use tests/recover-preview.mjs for anonymous named-host checks. Keep model acquisition disabled. Read NOTICE.md before redistributing anything.

This is a review build. The prior stable application remains separate. A successful rebuild, a visited chapter or a verified digest alone establishes no instructional outcome.
