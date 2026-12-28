# What’s new in WorkForge Preview 5 candidate 2

[Chat](https://mentor005--barros-workforge.netlify.app/#chat) · [Playground](https://mentor005--barros-workforge.netlify.app/#playground) · [Guide](../../docs/PLAYGROUND.md) · [Stable preview](https://barros-workforge.netlify.app/)

**Evaluation only.** The five corrections have engineering tests. Independent acceptance remains open. Production stays on Preview 4.1. The preceding candidate and its original receipt remain available at ca6a47d. This assessment supersedes its status claims.

| Finding | Reproduction and correction | Qualification boundary |
|---|---|---|
| D01 | The selected order moved from mismatch through ready to approved. Decision history retained the mismatch. WorkForge now samples the owner state and resamples on sharing. | A snapshot is time-bound. Outside the detail view the state is unknown. |
| D02 | An order of 15 with 12 delivered and a revision to 13 changes the hold from 3 to 2. The draft leaves the cause open. | Bounded whole-count comparisons and immediate corrections. Ambiguous inputs need clarification. |
| D03 | A Miramar MATH 151 prerequisite question with an unmet requirement and a follow-up returned MATH 150 and the catalog citation. PHYS 196 remained available. | The college determines eligibility. No external catalog audit. |
| D04 | Knowledge questions stand alone. Independent cases require a source observation and separate structured findings. Reviewed the exported JSON and rejected absent or replaced document sources. | A hint flag records only the in-app hint. An independent reviewer must assess the rationale, authenticity and transfer. |
| D05 | Corrected the isolated Lex 4i package label and displayed pin. The package version and similarly named tag are distinct. | Standalone owner code is unchanged. |

## Engineering matrix

| Gate | Result | Evidence and exclusions |
|---|---|---|
| G00 | PASS | Prior evaluation and stable checkpoints recovered. Original work order supplied in the session. |
| G01 | PASS | 40 domains retained. Local browser, academy, executive, workshop, participation, phone, accessibility, council and dispatch suites passed during correction. Both engines covered 15 examples, three guided and three transfer cases. |
| G02 | PARTIAL | Four pinned owners rebuilt with locked inputs. Controlled runtime and evaluation permissions remain separate from general distribution rights. |
| G03 | PASS | CognitionForge fresh inputs and two consumers, substituted results, wrong owner, disconnected runtime, missing calls and stale receipt tested. |
| G04 | PASS | Four isolated evaluation builds exercised. Catalog, recognition, approval and PDF review used actual owner applications. |
| G05 | PARTIAL | Cross-origin access, reset and single-frame switches checked. Parallel sessions excluded by single-tab constraint. |
| G06 | PARTIAL | Model-free chat, correction, uncertainty, refusal, topic switching and history exercised. Broader unfamiliar teaching scenarios need independent sampling. |
| G07 | PARTIAL | Real warm GPU inference in the existing dedicated local qualification profile. No acquisition or CPU inference trial. |
| G08 | PARTIAL | Cancellation and unload passed. Disposable incomplete CPU and damaged GPU entries rejected for cache startup. Disposable entries removed. No destructive full-model trial. |
| G09 | PARTIAL | No outside requests observed in scoped OCR trials or cached GPU run. No exhaustive network audit. |
| G10 | PASS | Selected state, explicit share and reset. Negative tests cover revision, request, app, commit, operation, enum and expanded messages. |
| G11 | PASS | Synthetic mismatch withheld approval until corrected, ambiguous amendment held, quote checked and PDF reviewed before download. |
| G12 | PASS | Three held-out images, separate signed synthetic replacement, saved PDF bytes and citation, generated document challenges and catalog change exercised on desktop. |
| G13 | PARTIAL | 8 GB Mac. Hosted file selection through OCR review took about 8.95 s, 2.97 s and 8.99 s for Claims, Realty and Lex. No remaining worker targets observed 750 ms after each exit. Peak sampled sum of Chrome RSS was 1,594,912 KiB, including shared pages. No combined sustained inference and OCR measurement. |
| G14 | PARTIAL | Fieldnote review exported at 390 × 844 in WebKit. Chrome and WebKit browser profiles, keyboard and sampled host axe checks. Physical phone, assistive technology and full embedded accessibility pending. |
| G15 | BLOCKED | No consented independent human outcome data. |
| G16 | PASS | New draft aliases only. Stable HTML SHA-256 identical before and after. |
| G17 | PASS | Evaluation scope only. Clean GitHub host checkout and four fresh owner builds from local pinned Git sources with authorized inputs. All five staged directories matched. [139 anonymous file checks](anonymous.json) matched. Host denies framing. Children allow only the new evaluation parent. |
| G18 | PARTIAL | Independent recheck and executive approval outstanding. |

## Reproduction

Check out 71607ddcc24d4c15e6a9151655c941bc1e046c25 and check verification/SHA256SUMS. Follow the authorized owner build and one-tab instructions in the guide. Run tests sequentially. Use the separate acceptance package for the held-out tests and private fixtures. Never copy them into the public checkout for distribution. Repeat the browser trials with WF_PREVIEW set to the evaluation origin. Use tests/recover-preview.mjs only after staging. Compare the five individual directories including their headers. Netlify CLI metadata outside those directories is excluded.

For rollback, return to the [original evaluation](https://mentor004--barros-workforge.netlify.app/#playground) or the stable preview. No production rollback or migration is required. Drafts have separate storage. Export work before changing origins.

[Desktop review](claims-case.png) · [Mobile review](mobile-fieldnote-case.png) · [Build receipt](BLACKBOX.json)
