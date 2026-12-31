# Working with AI from the first conversation

[Open the chapter](https://review010--barros-workforge.netlify.app/#B01-01) · [Review files](https://review010-source--barros-workforge.netlify.app/)

Start with the reader and the decision they need to make. “Help with my report” allows the assistant to invent a format. “Ask about my routine first” gives you a chance to explain where the figures come from and who needs them. Dictating the first message works too. Check names and numbers before you send it.

![The first conversation on desktop](screens/010/chromium-opening.png)

## Keep or change the answer

Open the first message in the composer. Its three questions cover the inbox, the definition of finished and the audience. Continue with the list and the Monday decision. With twelve requests and nine closed, three remain open. A correction to ten closed leaves two. The total stays fixed. The assistant can revise a report from these counts. It cannot infer names, send a message or establish that the list was current.

Use the local report on the page or ask for a report file. Save the HTML, open it in a browser, change the two counts and save the text. Try making the closed count larger than the total. Correct the input before reusing the report. For a different task, describe the number of seats and confirmed volunteers for a shift and specify what to do if a confirmation is missing. An external AI can work from the portable conversation. Share only material you intend that service to receive.

[Phone layout](screens/010/webkit-opening.png) · [Offline file](screens/010/webkit-file.png) · [Conversation stages](screens/010/cycle.png)

## Where the answer comes from

The twelve books read curriculum/library.json. The chapter dialogue supplies a goal, questions, replies, reasons, a revision and a second setting. src/journey.js renders those turns and exports a readable conversation. src/conversation.js supplies lesson help and supported revisions through the existing CognitionForge executive. The guide can return an authored answer for an example. Changed counts, dashboard rows and explicit document facts use bounded operations. An unfamiliar open-ended request may need the portable prompt and a separate assistant. A hierarchical prompt communicates priorities. Indentation alone runs nothing and gives no permissions.

Use src/dashboard-briefs.js with the dashboard chapter for ten business reports and a spreadsheet. Compare changed figures against an independent calculation. Treat operational applications as demonstrations. The worked instructions show how to commission comparable tools. See [runtime responsibilities](RUNTIME.md) and [the previous environment guide](REVIEW-R4.md) for model controls, account boundaries and earlier examples.

## Rebuild and check

1. Download the archive and SHA256SUMS from Review files. Verify the ZIP against that list. Extract into a fresh directory and run `shasum -a 256 -c verification/SHA256SUMS`.
2. Supply the separately licensed Git checkouts in ../workforge-owners using the keys and commits in owners.json. Build with Node 22.22.3, `npm ci --ignore-scripts`, `npm test` and `npm run build`. From this directory run `shasum -a 256 -c /path/to/BUILD-SHA256SUMS`. See NOTICE.md for reuse boundaries. Playground editions also require the authorized releases in WF_OWNERS. Run `node playground/serve.mjs --stage` for their staged files.
3. Compare the public review to verification/review-010.json. With Chrome and Playwright WebKit installed, use `WF_URL=https://review010--barros-workforge.netlify.app node tests/first-conversation.mjs`. This opens one page at a time, changes the example, downloads the report, tests inconsistent input and reads the saved result. Run tests/intent-browser.mjs separately with the same URL. Keep model downloads off.
4. Independently try a problem outside the examples. Compare the response with your original facts and open the result on a second device. Record changed inputs, unresolved errors and any help needed. Matching file hashes only establishes byte identity. A reviewer and an unaided learner must evaluate the instruction separately.
