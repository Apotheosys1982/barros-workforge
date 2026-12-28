# Build, break and repair a dashboard

[Handover queue](https://barros-workforge.netlify.app/#workshop) · [Sales decisions](https://barros-workforge.netlify.app/#workshop-1-0) · [Invoice exceptions](https://barros-workforge.netlify.app/#workshop-2-0)

## A first run for a shift lead

A close-of-shift discussion starts with two claims. “Our team averages 30 minutes” and “we have a delay that has already passed an hour.” Could both be true? Before you look at the board, write the question the next shift must answer.

1. **Prompt.** Keep the first draft. Rewrite it so the next employee knows which order to check, what evidence to quote and where to stop. Read both versions aloud. Keep a test for a credible wrong answer.
2. **Context.** Ask what each document contributes. A current register tells you how long an order waited. The signed rule tells you which waits are late. The exception procedure says what to do when the input cannot be trusted. Try selecting both versions of the rule and inspect the feedback.
3. **Harness.** Run a persistent duplicate with checking disabled. Turn identity checking on. Compare a repaired duplicate with one that remains after one retry. In the first run WorkForge supplied a final safety stop. In the second your policy should stop the bad record.
4. **Graph.** Open Calculate. Remove its direct input from Read and connect Validate. Have Combine wait for Find exceptions as well as Calculate. Try making Validate wait for Find exceptions. Why can neither start? Remove the back edge. Compare the execution waves with your predicted order.
5. **Build.** Count the open orders and sum their minutes before building. Note the headline produced by the competing rule. Change the rule, rebuild, and inspect the priority list. Use **Change a record** to move one wait from 30 to 31 minutes. Predict both the change to the mean and whether a new ID will appear. Restore the original sample for verification.
6. **Transfer.** Change to the print shop. Work without the solution from the handover. Identify the replacement threshold. Test equality, a closed rush order and the empty population. Hand your exported dashboard to another reader and ask them to explain a flag without the original conversation.

## Different questions require different evidence

For sales, compare won divided by all opportunities with won divided by decisions. Add a new lead. Only one ratio should change. Compare stale and overdue separately. A repeated contact can own separate deals.

For transactions, find a line where wrong fields produce a correct total. Compare the net adjustment with the sum of absolute changes. A missing price blocks a comparison, while a verified zero is a number. Route the ambiguous line to a reviewer.

## Files and authority

**Save project file** captures the session inputs, edges, selections and predictions for a predefined register. Use **Open a project file** to restore them. **Download brief** preserves text for human review. **Download working HTML** embeds the latest applied rows and a fixed renderer. It has no network dependency. An in-app file viewer may not run scripts. Use a browser that supports local HTML. Filters and routing history reset when the file reopens. Neither file grants permission to call a service.

**Export my work** on a library case produces an editable plain-text record of the three drafts. The worked responses are newly authored synthetic examples. No external organization supplied or approved them.

## Review a learner’s handoff

Ask a second person to change one input and derive the expected output before opening the dashboard. Check whether the learner can explain why the result moved, what stayed invariant, how to restore the previous state and which decisions still need approval. Record any help given. A passing fixture alone does not establish that the person can design an unfamiliar dashboard.
