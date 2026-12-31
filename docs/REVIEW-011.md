# Working with AI from an unfinished idea

[Read the opening](https://review011s--barros-workforge.netlify.app/#B01-01) · [Open free chat](https://review011s--barros-workforge.netlify.app/#chat) · [Commission a dashboard](https://review011s--barros-workforge.netlify.app/#B04-01)

Explain the part you know. You can say “I keep losing the thread when I try to explain my project. Ask me one question before proposing anything.” An answer about missing facts suggests a different next move from an answer about an unfamiliar audience. Explore the difference before picking a deliverable. The examples on the page are written demonstrations. You can read the full exchanges, including corrections and alternative directions, with the model off.

![Opening on phone-sized WebKit](screens/011a/webkit-begin.png)

Choose **Chat** beside a chapter to focus on the same conversation. **Read** returns to your place. In the separate free chat, try an unrelated situation. Describe a constraint, compare two approaches and choose your own third approach. For an exact revision, say “Change paper log to chalkboard.” Review the current notes. If the phrase has two possible targets, identify a longer unique phrase. Ask for a portable brief or a work order. No tool is dispatched. An external operator would still need to check the scope, perform the work and return verifiable results.

![Revised project on phone-sized WebKit](screens/011a/webkit-choice.png)

**Continue in another AI** opens an editable transcript up to the selected reply. Remove anything inappropriate for the destination. Save text or copy and paste it yourself. Download attached files separately. This selection includes the previous conversation, including earlier corrections. A current project brief is a better choice when only the revised instructions should travel.

Use the history icon for optional local storage, restoration or export. Chapter histories and free chat are separate. New chat keeps the old exchange accessible from history for the session. Browser storage is unencrypted. Keep old archives with the matching review build. A changed chapter or procedure can prevent replay.

## Optional model

Open **Local AI** to inspect the profiles, storage and browser eligibility. A download starts only after you select it. The CPU model is about 753 MB and the GPU model about 986 MB. Allow space for runtime files and extra working memory. The guide still works without either. When the model is ready, enable the explanation beside the composer. Check the separate unverified reply against the sources. Generated prose may repeat, miss a condition or be withheld by the filter. The animation reveals completed text in small steps. It does not measure token generation speed.

**Cancel / unload** stops the worker. Reopening the page starts with inference off. Use **Verify & start cached model** to read back a complete profile. If that fails, remove damaged files, check the device and decide whether to authorize a new download. Use **Remove files** to delete an unloaded model. The model host receives download requests. The app does not forward prompts to a remote inference provider. Keyboard dictation is controlled by your operating system.

## Engineering review

Keep independent review inputs outside this tree. For an authorized reconstruction use Node 22, the locked dependencies and the separately supplied owner trees documented in [recovery](../recovery/RECOVERY.md). From the project directory run the following with the four pinned application checkouts built in the parent folder specified by WF_OWNERS. The host also expects ../workforge-owners as documented in owners.json.

    shasum -a 256 -c verification/SHA256SUMS
    npm ci --ignore-scripts
    npm test
    npm run build
    node playground/serve.mjs

Restart that server after every build. It reads the file map on startup. A second terminal can run the following with Chrome and Playwright WebKit available.

    node tests/scoped-chat.mjs
    node tests/first-conversation.mjs
    node tests/controls.mjs
    node tests/review-exchange.mjs < /private/path/to/your-cases.json

Supply a JSON array of objects containing a route such as chat or B01-01 and a questions array of strings. Every object gets a fresh browser context, each question in it sees earlier turns. Set WF_PHONE=1 to use phone-sized WebKit. For the hosted exchange set WF_URL=https://review011s--barros-workforge.netlify.app. Output includes the supplied inputs, replies and downloaded text. Keep it private. The runner provides observations with inference off and has no scoring rules. The controls script mutates disposable local views and intercepts model traffic. It never qualifies live inference or teaching. Inspect source identity separately with the hashes in verification/review-011a.json.

The review concerns the first book and the shared workspace. Remaining article coverage, independent instructional review, real learner transfer, physical phones and deployment readiness are separate decisions. Preserve the previous stable release.
