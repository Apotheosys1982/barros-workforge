# What’s new in WorkForge Preview 5 candidate 2 verification

The retest adds checks for stable HTML variants, actual saved artifacts, revised counts and interrupted model setup. No product code or deployment changed. [Stable Preview 4.1](https://barros-workforge.netlify.app/) and the [evaluation playground](https://mentor005--barros-workforge.netlify.app/#playground) remain separate.

## Stable delivery

The stable source e11aede537e941cbe2aab08105540b95fa3ce020 produces two observed delivery forms. SHA-256 applies to the body after transport decompression.

| Body | Bytes | SHA-256 |
|---|---:|---|
| Rebuilt index and unmodified response | 3100 | 5318279aa17cbb1d4d7b2c8178a88c1e95d2e5dba913902c3447fac9a780e7d8 |
| Recorded hosted index | 3635 | 8c47ccda9c25bfc21809a0ff7ceff13134c01f1d672cc1dcf753ac971dea0047 |

The original [delivery test](https://github.com/Apotheosys1982/barros-workforge/blob/e11aede537e941cbe2aab08105540b95fa3ce020/tests/deployment.mjs) already checks the exact Netlify comment and HUD script digests. Removing those two verified additions yields the identical rebuilt HTML. The recorded hosted manifest is unchanged. Raw exact-match counts were 36/36 with the original verifier and 35/36 on a separate identity-encoding run. Both forms were observed on repeat GET requests. No reliable selection rule was established. Compare both exact digests and preserve any new variation as a failure. Never remove arbitrary scripts or whitespace.

## Repeat the checks

Use the authorized recovery instructions in [the guide](../../docs/PLAYGROUND.md). Keep one browser tab and run the scripts sequentially. For the stable probe pass a separate, built Preview 4.1 checkout. Run from a scratch directory if retaining an earlier stable-readback.json. The probe records encoded and decoded digests and tests a one-byte mutation.

~~~sh
node tests/stable-readback.mjs /path/to/rebuilt-preview-4.1
node tests/retest-chat.mjs
node tests/roundtrip.mjs
node tests/cancel-offline.mjs
~~~

The last three default to the local evaluation server. For the two interaction tests set WF_PREVIEW to the approved evaluation origin without a trailing slash to check the remote draft. Keep cancellation testing local. It blocks external transfers in a disposable browser. Chrome, Tesseract and pdftotext are required for the full desktop trial. The review test includes a macOS process RSS sampler. Do not infer a unique memory footprint by summing shared pages.

For a focused trial supply a single owner ID to roundtrip.mjs (claims, realty, lex or fieldnote). Check evidence/roundtrip for recovered images, saved JSON reviews, a parsed PDF and per-run hashes. A retry must save identical source bytes. A new document case must reject the previous source. JSON exports represent the decision at the time of the check. Independently verify the current state before relying on any historical review.

## Scope

Desktop Chrome recovered four new source-bound reviews from the evaluation deployment. The transaction trial exercised an empty selection, invalid signature, ambiguous unsigned amendment and separately reviewed synthetic replacement. The order trial verified a mismatch and sampled it again after simulated approval. The quotation trial rejected fabricated text, matched the exact source and verified the downloaded PDF digest and page citation. WebKit also exported a Fieldnote review using a phone-size viewport.

Testing covered 20 unit cases and 14 regression scripts. Browser profiles do not establish physical phone behavior. No human learning outcomes were measured. Wider rights, sustained loads, concurrent sessions, assistive technology, full acquisition and CPU inference remain open. No promotion decision was made.
